'use client';

import { useId, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { api } from '@/lib/content/api';
import type { ConsentResult } from '@/lib/content/consent';
import { cn } from '@/lib/utils';
import { useFocusReturn } from './useFocusReturn';

/** Whether a client agreed that footage of their job may be used for marketing. */
export function JobPermission({
  job,
  allowed,
  canChange,
  onChanged,
}: {
  job: { id: string; number: string };
  allowed: boolean;
  canChange: boolean;
  onChanged: (allowed: boolean) => void;
}) {
  const id = useId();
  const [asking, setAsking] = useState<boolean | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ConsentResult | null>(null);
  const focus = useFocusReturn(() => document.getElementById(id));

  const save = async () => {
    const answer = asking!;
    setBusy(true);
    try {
      const outcome = await api<ConsentResult>(`/jobs/${job.id}/consent`, {
        method: 'PUT',
        body: { allowed: answer, note: note.trim() || null },
      });
      setAsking(null);
      setNote('');
      onChanged(answer);
      if (outcome.takenBack.length + outcome.notStopped.length + outcome.alreadyOut.length) setResult(outcome);
      else toast.success(answer ? `Footage of ${job.number} may be used` : `Footage of ${job.number} is blocked`);
    } catch (problem) {
      toast.error((problem as Error).message);
    }
    setBusy(false);
  };

  return (
    <div className="flex min-h-11 items-center gap-3">
      <Switch id={id} checked={allowed} disabled={!canChange || busy} onCheckedChange={(on) => setAsking(on)} />
      <Label htmlFor={id} className="leading-snug">
        Client of {job.number} allows marketing use
      </Label>

      <Dialog open={asking !== null} onOpenChange={(open) => !open && !busy && setAsking(null)}>
        <DialogContent {...focus}>
          <DialogHeader>
            <DialogTitle>
              {asking ? `Did the client of ${job.number} say yes?` : `Block the footage of ${job.number}?`}
            </DialogTitle>
            <DialogDescription>
              {asking
                ? 'Record it only after the client agreed that footage of their property may be posted.'
                : 'Posts with this footage that have not gone out are taken back right away. Posts that are already public stay online until you remove them on each platform.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-note`}>Note (optional)</Label>
            <Input
              id={`${id}-note`}
              value={note}
              maxLength={500}
              className="h-11 md:h-9"
              placeholder={asking ? 'Agreed by text message' : 'Client asked by phone'}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" className="h-11 md:h-9" disabled={busy} onClick={() => setAsking(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              className={cn('h-11 md:h-9', !asking && 'bg-red-700 text-white hover:bg-red-800')}
              disabled={busy}
              onClick={save}
            >
              {busy && <Loader2 className="animate-spin" />}
              {asking ? 'Yes, they agreed' : 'Block it'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={result !== null} onOpenChange={(open) => !open && setResult(null)}>
        <DialogContent {...focus}>
          <DialogHeader>
            <DialogTitle>The footage of {job.number} is blocked</DialogTitle>
            <DialogDescription>This is what happened to the posts that use it.</DialogDescription>
          </DialogHeader>
          {result && (
            <div className="space-y-4 text-sm">
              <Posts title="Taken back, now drafts" posts={result.takenBack} />
              <Posts
                title="Not stopped: check these yourself"
                posts={result.notStopped.map(({ post, reason }) => `${post}: ${reason}`)}
              />
              <Posts title="Already public: remove them on each platform yourself" posts={result.alreadyOut} />
            </div>
          )}
          <DialogFooter>
            <Button type="button" className="h-11 md:h-9" onClick={() => setResult(null)}>
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Posts({ title, posts }: { title: string; posts: string[] }) {
  if (!posts.length) return null;
  return (
    <div>
      <p className="font-semibold">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
        {posts.map((post, index) => (
          <li key={index} className="break-words">
            {post}
          </li>
        ))}
      </ul>
    </div>
  );
}
