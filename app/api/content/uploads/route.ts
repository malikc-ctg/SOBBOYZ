import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/api-auth';
import { logAudit } from '@/lib/audit';
import { createServiceClient } from '@/lib/supabase/server';
import { CONTENT_ROLES, STORAGE_MISSING, isAssignedToJob, isContentStaff } from '@/lib/content/access';
import { ASSET_COLUMNS, finishUpload, goodParts, markAborted, type MediaAsset } from '@/lib/content/assets';
import { MAX_FILE_BYTES, PART_BYTES, fileType, partCount } from '@/lib/content/files';
import { STAGES, cleanTags } from '@/lib/content/library';
import { abortUpload, createUpload, isStorageConfigured, isUploadGone, listParts } from '@/lib/content/r2';

export const dynamic = 'force-dynamic';

const Body = z.object({
  filename: z.string().min(1).max(255),
  size: z.number().int().positive().max(MAX_FILE_BYTES),
  fingerprint: z.string().regex(/^[0-9a-f]{64}$/),
  jobId: z.string().uuid().nullish(),
  stage: z.enum(STAGES).default('other'),
  tags: z.array(z.string()).max(50).default([]),
});

/**
 * Starts an upload, or resumes the caller's unfinished upload of the same file:
 * the answer lists the parts storage already holds.
 */
export async function POST(request: Request) {
  const auth = await requireRole(CONTENT_ROLES);
  if (auth instanceof NextResponse) return auth;
  if (!isStorageConfigured()) return STORAGE_MISSING();

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid upload request (20 GB maximum per file)' }, { status: 400 });
  }
  const { filename, size, fingerprint, stage } = parsed.data;
  const jobId = parsed.data.jobId ?? null;
  const tags = cleanTags(parsed.data.tags);

  const type = fileType(filename);
  if (!type) {
    return NextResponse.json({ error: 'That file type is not supported' }, { status: 415 });
  }

  const service = await createServiceClient();
  if (!isContentStaff(auth.role)) {
    if (!jobId || !(await isAssignedToJob(service, auth, jobId))) {
      return NextResponse.json({ error: 'You can only upload to your own jobs' }, { status: 403 });
    }
  }

  const findOpen = async (): Promise<MediaAsset | null> => {
    let query = service
      .from('media_assets')
      .select(ASSET_COLUMNS)
      .eq('uploaded_by', auth.id)
      .eq('fingerprint', fingerprint)
      .eq('size_bytes', size)
      .eq('status', 'uploading');
    query = jobId ? query.eq('job_id', jobId) : query.is('job_id', null);
    const { data } = await query.maybeSingle();
    return (data as MediaAsset) ?? null;
  };

  const answer = (asset: MediaAsset, uploadedParts: number[], resumed: boolean) =>
    NextResponse.json({
      assetId: asset.id,
      status: asset.status,
      partSize: asset.part_size,
      partCount: partCount(asset.size_bytes, asset.part_size),
      uploadedParts,
      resumed,
    });

  const resume = async (asset: MediaAsset) => {
    try {
      const parts = goodParts(asset, await listParts(asset.object_key, asset.upload_id));
      return answer(asset, parts.map((p) => p.partNumber), true);
    } catch (error) {
      if (!isUploadGone(error)) throw error;
      // Storage dropped the upload: it either finished, or expired and starts over.
      const result = await finishUpload(service, asset);
      if (result.status === 'ready') return answer({ ...asset, status: 'ready' }, [], true);
      await markAborted(service, asset.id);
      return null;
    }
  };

  try {
    const open = await findOpen();
    if (open) {
      // The choices made this time count, not those of the interrupted try.
      const { error } = await service.from('media_assets').update({ stage, tags }).eq('id', open.id);
      if (error) throw error;
      const resumed = await resume(open);
      if (resumed) return resumed;
    }

    const id = randomUUID();
    const month = new Date().toISOString().slice(0, 7).replace('-', '/');
    const key = `originals/${month}/${id}.${type.extension}`;
    const uploadId = await createUpload(key, type.contentType);

    const { data, error } = await service
      .from('media_assets')
      .insert({
        id,
        object_key: key,
        original_filename: filename,
        content_type: type.contentType,
        kind: type.kind,
        size_bytes: size,
        fingerprint,
        status: 'uploading',
        upload_id: uploadId,
        part_size: PART_BYTES,
        job_id: jobId,
        uploaded_by: auth.id,
        stage,
        tags,
      })
      .select(ASSET_COLUMNS)
      .single();

    if (error) {
      await abortUpload(key, uploadId);
      // Two tabs started the same file at once: join the one that got there first.
      const other = error.code === '23505' ? await findOpen() : null;
      if (other) return (await resume(other)) ?? answer(other, [], true);
      throw error;
    }

    await logAudit({
      actorId: auth.id,
      actorEmail: auth.email,
      actorRole: auth.role,
      action: 'content.upload_started',
      entityType: 'media_asset',
      entityId: id,
      newValues: { filename, size, jobId },
    });
    return answer(data as MediaAsset, [], false);
  } catch (error) {
    console.error('Could not start upload', error);
    return NextResponse.json({ error: 'Could not start the upload' }, { status: 502 });
  }
}
