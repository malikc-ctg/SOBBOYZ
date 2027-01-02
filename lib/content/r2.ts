/**
 * Private Cloudflare R2 storage for original media, through its S3 API.
 *
 * Browsers only ever get short-lived links to upload one numbered part of one
 * multipart upload, or to read one finished object. No link can write a whole
 * object, and a part link stops working once its upload is completed, so a
 * finished original cannot be overwritten from outside the server.
 */
import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListPartsCommand,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { Readable } from 'stream';

const LINK_SECONDS = 60 * 60;

export interface UploadedPart {
  partNumber: number;
  size: number;
  etag: string;
}

export function isStorageConfigured(): boolean {
  return Boolean(
    (process.env.R2_ENDPOINT || process.env.R2_ACCOUNT_ID) &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET
  );
}

let shared: S3Client | undefined;

function storage() {
  if (!isStorageConfigured()) throw new Error('R2 storage is not configured');
  const client = (shared ??= new S3Client({
    region: 'auto',
    // R2_ENDPOINT points local testing at an S3 stand-in.
    endpoint: process.env.R2_ENDPOINT || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
    // The SDK's default checksums end up inside part links and R2 rejects them.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  }));
  return { client, Bucket: process.env.R2_BUCKET! };
}

/** True when the multipart upload no longer exists (completed, aborted or expired). */
export function isUploadGone(error: unknown): boolean {
  return (error as { name?: string })?.name === 'NoSuchUpload';
}

export async function createUpload(key: string, contentType: string): Promise<string> {
  const { client, Bucket } = storage();
  const result = await client.send(
    new CreateMultipartUploadCommand({ Bucket, Key: key, ContentType: contentType })
  );
  if (!result.UploadId) throw new Error('Storage did not return an upload id');
  return result.UploadId;
}

export async function signPart(key: string, uploadId: string, partNumber: number): Promise<string> {
  const { client, Bucket } = storage();
  return getSignedUrl(
    client,
    new UploadPartCommand({ Bucket, Key: key, UploadId: uploadId, PartNumber: partNumber }),
    { expiresIn: LINK_SECONDS }
  );
}

export async function listParts(key: string, uploadId: string): Promise<UploadedPart[]> {
  const { client, Bucket } = storage();
  const parts: UploadedPart[] = [];
  let marker: string | undefined;
  do {
    const page = await client.send(
      new ListPartsCommand({ Bucket, Key: key, UploadId: uploadId, PartNumberMarker: marker })
    );
    for (const part of page.Parts ?? []) {
      parts.push({ partNumber: part.PartNumber!, size: part.Size ?? 0, etag: part.ETag! });
    }
    marker = page.IsTruncated ? page.NextPartNumberMarker : undefined;
  } while (marker);
  return parts;
}

export async function completeUpload(key: string, uploadId: string, parts: UploadedPart[]): Promise<void> {
  const { client, Bucket } = storage();
  await client.send(
    new CompleteMultipartUploadCommand({
      Bucket,
      Key: key,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: [...parts]
          .sort((a, b) => a.partNumber - b.partNumber)
          .map((p) => ({ PartNumber: p.partNumber, ETag: p.etag })),
      },
    })
  );
}

export async function abortUpload(key: string, uploadId: string): Promise<void> {
  const { client, Bucket } = storage();
  try {
    await client.send(new AbortMultipartUploadCommand({ Bucket, Key: key, UploadId: uploadId }));
  } catch (error) {
    if (!isUploadGone(error)) throw error;
  }
}

/** Size of a stored object, or null when there is none. */
export async function objectSize(key: string): Promise<number | null> {
  const { client, Bucket } = storage();
  try {
    const head = await client.send(new HeadObjectCommand({ Bucket, Key: key }));
    return head.ContentLength ?? null;
  } catch (error) {
    if ((error as { name?: string })?.name === 'NotFound') return null;
    throw error;
  }
}

export async function signDownload(key: string, filename: string, asAttachment: boolean): Promise<string> {
  const { client, Bucket } = storage();
  const ascii = filename.replace(/[^\x20-\x7e]|["\\]/g, '_');
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket,
      Key: key,
      ResponseContentDisposition: `${asAttachment ? 'attachment' : 'inline'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    }),
    { expiresIn: LINK_SECONDS }
  );
}

/** A preview link that stays the same for an hour, so the browser can reuse the picture it has. */
export async function signPreview(key: string): Promise<string> {
  const { client, Bucket } = storage();
  const hour = LINK_SECONDS * 1000;
  return getSignedUrl(
    client,
    new GetObjectCommand({ Bucket, Key: key, ResponseCacheControl: 'private, max-age=3600' }),
    { expiresIn: 2 * LINK_SECONDS, signingDate: new Date(Math.floor(Date.now() / hour) * hour) }
  );
}

export async function putPreview(key: string, jpeg: Buffer): Promise<void> {
  const { client, Bucket } = storage();
  await client.send(new PutObjectCommand({ Bucket, Key: key, Body: jpeg, ContentType: 'image/jpeg' }));
}

export async function openObject(key: string): Promise<Readable> {
  const { client, Bucket } = storage();
  const { Body } = await client.send(new GetObjectCommand({ Bucket, Key: key }));
  return Body as Readable;
}

/** Fine to repeat: removing an object that is already gone succeeds. */
export async function deleteObject(key: string): Promise<void> {
  const { client, Bucket } = storage();
  await client.send(new DeleteObjectCommand({ Bucket, Key: key }));
}
