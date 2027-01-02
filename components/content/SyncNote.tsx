'use client';

import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/content/api';
import { formatWhen } from '@/lib/content/time';
import type { SyncState } from '@/lib/content/views';
import { cn } from '@/lib/utils';

/** How fresh the news from Zernio is, and a button to ask for more. */
export function SyncNote({ sync, onNews }: { sync: SyncState; onNews: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const refresh = async () => {
    setBusy(true);
    try {
      const { ran } = await api<{ ran: boolean }>('/sync?now=1', { method: 'POST' });
      if (!ran) toast.info('It was checked less than a minute ago');
      await onNews();
    } catch (problem) {
      toast.error((problem as Error).message);
    }
    setBusy(false);
  };
  const last = [sync.finished_at, sync.last_event_at].filter(Boolean).sort().pop();
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3">
      <span className={cn(sync.error && 'font-semibold text-red-900 [.dark_&]:text-red-200')}>
        {sync.error
          ? `The last check with Zernio failed: ${sync.error}`
          : last
            ? `Checked with Zernio ${formatWhen(last)}`
            : 'Not checked with Zernio yet'}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="-ml-2 h-11 px-2 text-xs md:h-7"
        disabled={busy}
        onClick={refresh}
      >
        <RefreshCw className={cn(busy && 'animate-spin')} /> Check now
      </Button>
    </span>
  );
}
