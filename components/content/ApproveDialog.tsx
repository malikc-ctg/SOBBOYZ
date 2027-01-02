'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ApiError } from '@/lib/content/api';
import type { LibraryFile } from '@/lib/content/library';
import { captionFor, platformName, type PostContent } from '@/lib/content/post-rules';
import { formatWhen } from '@/lib/content/time';
import { Still } from './MediaView';
import { PlatformIcon, Problem } from './parts';
import { useFocusReturn } from './useFocusReturn';

/** The last look before a post leaves the app. */
export function ApproveDialog({
  content,
  pictures,
  accountName,
  onClose,
  onApprove,
}: {
  content: PostContent;
  /** What goes out, in order: the cover photo if there is one, then the video or photos. */
  pictures: LibraryFile[];
  accountName: (accountId: string) => string | undefined;
  onClose: () => void;
  onApprove: (confirmedTikTok: boolean) => Promise<void>;
}) {
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const onTikTok = content.platforms.some(({ platform }) => platform === 'tiktok');

  const approve = async () => {
    setBusy(true);
    setProblems([]);
    try {
      await onApprove(agreed);
    } catch (problem) {
      const { problems: list } = problem as ApiError;
      setProblems(list?.length ? list : [(problem as Error).message]);
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent {...useFocusReturn()}>
        <DialogHeader>
          <DialogTitle>{content.scheduled_for ? 'Approve and schedule?' : 'Approve and post now?'}</DialogTitle>
          <DialogDescription>
            {content.scheduled_for
              ? `It goes out on ${formatWhen(content.scheduled_for)}, Toronto time. You can take it back until shortly before.`
              : 'It becomes public within minutes. A post that is out can only be removed on each platform.'}
          </DialogDescription>
        </DialogHeader>

        <ul className="flex gap-2 overflow-x-auto" aria-label="What goes out">
          {pictures.map((file) => (
            <li key={file.id} className="aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg border border-border">
              <Still file={file} at={content.cover_ms} />
            </li>
          ))}
        </ul>

        <ul className="divide-y divide-border rounded-xl border border-border">
          {content.platforms.map((target) => (
            <li key={target.accountId} className="flex items-start gap-3 p-3">
              <PlatformIcon platform={target.platform} className="mt-0.5 h-4 w-4" />
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {platformName(target.platform)}
                  <span className="font-normal text-muted-foreground"> {accountName(target.accountId)}</span>
                </p>
                <p className="line-clamp-2 break-words text-xs text-muted-foreground">
                  {captionFor(content, target) || 'No caption'}
                </p>
              </div>
            </li>
          ))}
        </ul>

        {onTikTok && (
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
            <Checkbox
              className="mt-0.5 h-5 w-5"
              checked={agreed}
              disabled={busy}
              onCheckedChange={(checked) => setAgreed(checked === true)}
            />
            <span>
              I checked this post, and I agree to TikTok’s{' '}
              <a
                href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en"
                target="_blank"
                rel="noreferrer"
                className="font-semibold underline underline-offset-4"
              >
                Music Usage Confirmation
              </a>
              .
            </span>
          </label>
        )}

        {problems.length > 0 && (
          <Problem>
            <ul className="space-y-1">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </Problem>
        )}
        {busy && (
          <p className="text-sm text-muted-foreground" role="status">
            Sending the files to Zernio. A large video takes a minute or two. It continues if you leave this page.
          </p>
        )}

        <DialogFooter className="gap-2">
          <Button type="button" variant="ghost" className="h-11 md:h-9" disabled={busy} onClick={onClose}>
            Not yet
          </Button>
          <Button type="button" className="h-11 md:h-9" disabled={busy || (onTikTok && !agreed)} onClick={approve}>
            {busy && <Loader2 className="animate-spin" />}
            {content.scheduled_for ? 'Approve and schedule' : 'Approve and post'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
