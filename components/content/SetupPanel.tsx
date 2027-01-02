'use client';

import { useState } from 'react';
import { CheckCircle2, CircleDashed, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/content/api';
import { Problem, Section } from './parts';
import { useApi } from './useApi';

interface Setup {
  storage: boolean;
  zernio: boolean;
  zernioProblem: string | null;
  webhook: boolean;
  schedule: boolean;
  email: boolean;
}

/** What still has to be connected. Gone once everything is. */
export function SetupPanel() {
  const { data, reload } = useApi<Setup>('/setup');
  const [busy, setBusy] = useState(false);
  if (!data || (data.storage && data.zernio && !data.zernioProblem && data.webhook && data.schedule && data.email)) return null;

  const connect = async () => {
    setBusy(true);
    try {
      await api('/setup', { method: 'POST' });
      toast.success('Live updates are on');
      await reload();
    } catch (problem) {
      toast.error((problem as Error).message);
    }
    setBusy(false);
  };

  const steps: { done: boolean; title: string; how: React.ReactNode; action?: React.ReactNode }[] = [
    {
      done: data.storage,
      title: 'File storage',
      how: 'Add R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY in Vercel, then redeploy.',
    },
    {
      done: data.zernio && !data.zernioProblem,
      title: 'Zernio',
      how: 'Add ZERNIO_API_KEY in Vercel, then redeploy.',
    },
    {
      done: data.webhook,
      title: 'Live updates from Zernio',
      how: 'Shows within seconds when a post went out or failed. Without it, this app checks when someone opens it, and once a day.',
      action: data.zernio && !data.zernioProblem && (
        <Button type="button" size="sm" className="h-11 md:h-8" disabled={busy} onClick={connect}>
          {busy && <Loader2 className="animate-spin" />} Turn on
        </Button>
      ),
    },
    {
      done: data.schedule,
      title: 'Daily check',
      how: 'Add CRON_SECRET, any long random text, in Vercel, then redeploy.',
    },
    { done: data.email, title: 'Emails about failed posts', how: 'Add RESEND_API_KEY in Vercel, then redeploy.' },
  ];

  return (
    <Section title="Finish the setup" aside={`${steps.filter((step) => step.done).length} of ${steps.length} done`}>
      {data.zernioProblem && <Problem>Zernio answered: {data.zernioProblem}</Problem>}
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {steps.map(({ done, title, how, action }) => (
          <li key={title} className="flex items-start gap-3 p-3">
            {done ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 [.dark_&]:text-emerald-400" aria-label="Done" />
            ) : (
              <CircleDashed className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-label="Missing" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{title}</p>
              {!done && <p className="break-words text-xs leading-relaxed text-muted-foreground">{how}</p>}
            </div>
            {!done && action}
          </li>
        ))}
      </ul>
    </Section>
  );
}
