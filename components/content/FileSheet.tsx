'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Download, Loader2, PenSquare, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { api } from '@/lib/content/api';
import { formatBytes } from '@/lib/content/files';
import type { LibraryFile } from '@/lib/content/library';
import type { ContentPost } from '@/lib/content/post-rules';
import { formatLength, nameOfPost } from '@/lib/content/status';
import { formatWhen } from '@/lib/content/time';
import { JobPermission } from './JobPermission';
import { useMe } from './Me';
import { MediaView } from './MediaView';
import { JobPicker, StageChips, TagInput } from './fields';
import { Problem, StatusTag } from './parts';
import { useApi } from './useApi';
import { useFocusReturn } from './useFocusReturn';

/** Everything about one file, beside the library. */
export function FileSheet({
  id,
  onClose,
  onChanged,
  onDeleted,
}: {
  id: string;
  onClose: () => void;
  onChanged: (file: LibraryFile) => void;
  onDeleted: (id: string) => void;
}) {
  const me = useMe();
  const { data, error, setData, reload } = useApi<{ file: LibraryFile; posts: ContentPost[] }>(`/assets/${id}`);
  const [saving, setSaving] = useState(false);
  const file = data?.file;
  const canEdit = me.isAdmin || file?.uploaded_by === me.id;

  const show = (changed: LibraryFile) => {
    setData((current) => current && { ...current, file: changed });
    onChanged(changed);
  };

  const save = async (change: { stage?: string; tags?: string[]; jobId?: string | null }) => {
    setSaving(true);
    try {
      show((await api<{ file: LibraryFile }>(`/assets/${id}`, { method: 'PATCH', body: change })).file);
    } catch (problem) {
      toast.error((problem as Error).message);
    }
    setSaving(false);
  };

  const remove = async () => {
    try {
      await api(`/assets/${id}`, { method: 'DELETE' });
      toast.success('The file was deleted');
      onDeleted(id);
    } catch (problem) {
      toast.error((problem as Error).message);
    }
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent {...useFocusReturn()} className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-md">
        <div className="space-y-1 p-4 pr-12">
          <SheetTitle className="break-all text-base">{file?.original_filename ?? 'File'}</SheetTitle>
          {/* This font squeezes "1.1" together until it reads as 11. */}
          <SheetDescription className="text-xs [font-kerning:none]">
            {file &&
              [
                formatBytes(file.size_bytes),
                file.width && file.height && `${file.width} × ${file.height}`,
                file.duration_ms !== null && formatLength(file.duration_ms),
                `${file.uploader_name ?? 'Uploaded'}, ${formatWhen(file.created_at)}`,
              ]
                .filter(Boolean)
                .join(' · ')}
          </SheetDescription>
        </div>
        {error && <Problem className="mx-4">{error}</Problem>}
        {!file && !error && <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />}
        {file && (
          <>
            <MediaView file={file} className="h-[48dvh] w-full shrink-0" />
            <div className="space-y-5 p-4">
              <StageChips value={file.stage} onChange={(stage) => save({ stage })} disabled={!canEdit || saving} showLabel />

              <div className="space-y-1.5">
                <Label htmlFor="file-job">Job</Label>
                <JobPicker
                  id="file-job"
                  disabled={!canEdit || saving}
                  value={
                    file.job_id
                      ? { id: file.job_id, job_number: file.job_number ?? 'Job', customer_name: file.customer_name }
                      : null
                  }
                  onChange={(job) => job?.id !== file.job_id && save({ jobId: job?.id ?? null })}
                />
                {file.job_id ? (
                  <JobPermission
                    job={{ id: file.job_id, number: file.job_number ?? 'this job' }}
                    allowed={file.consent}
                    canChange={me.isAdmin}
                    onChanged={(consent) => {
                      show({ ...file, consent });
                      // A "no" may have taken posts back, which the list below shows.
                      void reload();
                    }}
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Link the job this was filmed at. Without it, nobody knows whose permission it needs.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="file-tags">Tags</Label>
                <TagInput id="file-tags" value={file.tags} disabled={!canEdit || saving} onChange={(tags) => save({ tags })} />
              </div>

              {data.posts.length > 0 && (
                <div className="space-y-1">
                  <p className="text-sm font-medium">Used in</p>
                  <ul className="divide-y divide-border">
                    {data.posts.map((post) => (
                      <li key={post.id}>
                        <Link
                          href={`/sobadmin/content/posts/${post.id}`}
                          className="flex min-h-11 items-center justify-between gap-3 text-sm hover:underline"
                        >
                          <span className="truncate">{nameOfPost(post)}</span>
                          <StatusTag status={post.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                {me.isAdmin && (
                  <Button asChild className="h-11 md:h-9">
                    <Link
                      href={`/sobadmin/content/posts/new?${file.stage === 'final' || file.kind === 'image' ? 'media' : 'source'}=${file.id}`}
                    >
                      <PenSquare /> {file.stage === 'final' || file.kind === 'image' ? 'Post this' : 'Use in a post'}
                    </Link>
                  </Button>
                )}
                <Button asChild variant="outline" className="h-11 md:h-9">
                  <a href={`/api/content/assets/${file.id}/url?download=1`}>
                    <Download /> Download
                  </a>
                </Button>
                {me.isAdmin && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" className="ml-auto h-11 md:h-9">
                        <Trash2 /> Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="os-modal-surface max-w-[calc(100%-1.5rem)] rounded-xl sm:max-w-lg">
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this file for good?</AlertDialogTitle>
                        <AlertDialogDescription>
                          The original of {file.original_filename} is erased and cannot be brought back. Posts that are already
                          public stay online.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter className="gap-2">
                        <AlertDialogCancel className="h-11 md:h-9">Keep it</AlertDialogCancel>
                        <AlertDialogAction className="h-11 bg-red-700 text-white hover:bg-red-800 md:h-9" onClick={remove}>
                          Delete for good
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
