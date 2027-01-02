'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { Check, Copy, Loader2, MoreHorizontal, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { api, type ApiError } from '@/lib/content/api';
import type { LibraryFile } from '@/lib/content/library';
import {
  PLATFORMS,
  byPlatform,
  TITLE_LIMIT,
  findProblems,
  footageWithoutJob,
  newTarget,
  platformName,
  type ContentPost,
  type Platform,
  type PostTarget,
} from '@/lib/content/post-rules';
import { formatLength } from '@/lib/content/status';
import { addDays, fromToronto, suggestTime, torontoDay, torontoTime } from '@/lib/content/time';
import { cn } from '@/lib/utils';
import { ApproveDialog } from './ApproveDialog';
import { FilePicker, forPost, only, toggle } from './FilePicker';
import { FileSheet } from './FileSheet';
import { JobPermission } from './JobPermission';
import { MediaView, Still } from './MediaView';
import { Chips } from './fields';
import { Picture, PlatformIcon, Problem, Section, StatusTag } from './parts';
import { useApi } from './useApi';
import { useDraft, type SaveState } from './useDraft';
import { useFocusReturn } from './useFocusReturn';

interface Account {
  id: string;
  platform: Platform;
  name: string;
  usable: boolean;
}

const SAVE_STATE: Record<SaveState, string> = {
  saved: 'Saved',
  unsaved: 'Saving...',
  saving: 'Saving...',
  failed: 'Not saved',
};

/** Writing a post. It is saved as you go; nothing leaves the app before someone approves it. */
export function Composer({
  post,
  files: firstFiles,
  onMoved,
}: {
  post: ContentPost;
  files: LibraryFile[];
  /** The post changed hands: approved, sent, or changed by someone else. */
  onMoved: () => Promise<void>;
}) {
  const router = useRouter();
  const { content, change, save, state, problem } = useDraft(post);
  const [files, setFiles] = useState(() => new Map(firstFiles.map((file) => [file.id, file])));
  const { data: connected, error: notConnected } = useApi<{ accounts: Account[] }>('/accounts');
  const [picking, setPicking] = useState<'media' | 'sources' | 'cover' | null>(null);
  const [openFile, setOpenFile] = useState<string | null>(null);
  const [asking, setAsking] = useState<'approve' | 'changes' | 'delete' | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const focusAfterChanges = useFocusReturn();
  const focusAfterDelete = useFocusReturn(() => menu.current);

  const know = (found: LibraryFile[]) =>
    setFiles((current) => new Map([...Array.from(current), ...found.map((file) => [file.id, file] as const)]));
  const pick = (ids: string[]) => ids.flatMap((id) => files.get(id) ?? []);

  const media = pick(content.media_ids);
  const video = media.find((file) => file.kind === 'video');
  const cover = content.cover_asset_id ? files.get(content.cover_asset_id) : undefined;
  const problems = useMemo(() => findProblems(content, files), [content, files]);
  const jobs = new Map(
    pick([...content.media_ids, ...content.source_ids, content.cover_asset_id ?? '']).flatMap((file) =>
      file.job_id ? [[file.job_id, file] as const] : []
    )
  );
  const strangers = footageWithoutJob(content, files);

  const accounts = connected?.accounts ?? [];
  const accountName = (id: string) => accounts.find((account) => account.id === id)?.name;
  const changeTarget = (accountId: string, part: Partial<PostTarget>) =>
    change({
      platforms: content.platforms.map((target) => (target.accountId === accountId ? { ...target, ...part } : target)),
    });
  const tiktok = content.platforms.find((target) => target.platform === 'tiktok');

  /** Runs a step that other people see, always on the version that is on screen. */
  const step = async (body: Record<string, unknown>, done: string) => {
    setBusy(true);
    try {
      await api(`/posts/${post.id}/actions`, { method: 'POST', body: { ...body, version: await save() } });
      toast.success(done);
      await onMoved();
    } catch (failure) {
      toast.error((failure as Error).message);
    }
    setBusy(false);
  };

  const approve = async (confirmedTikTok: boolean) => {
    const version = await save();
    try {
      const { post: sent } = await api<{ post: ContentPost }>(`/posts/${post.id}/actions`, {
        method: 'POST',
        body: { action: 'approve', version, confirmedTikTok },
      });
      if (sent.status === 'scheduled') toast.success('Scheduled');
      else if (sent.status === 'publishing' || sent.status === 'published') toast.success('It is going out now');
    } catch (failure) {
      // Refused: nothing happened. Anything else, such as a lost answer: show where the post really stands.
      if ((failure as ApiError).status !== 422) await onMoved();
      throw failure;
    }
    setAsking(null);
    await onMoved();
  };

  const duplicate = async () => {
    try {
      await save();
      const { post: copy } = await api<{ post: ContentPost }>(`/posts/${post.id}/actions`, {
        method: 'POST',
        body: { action: 'duplicate' },
      });
      router.push(`/sobadmin/content/posts/${copy.id}`);
    } catch (failure) {
      toast.error((failure as Error).message);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api(`/posts/${post.id}`, { method: 'DELETE' });
      toast.success('The draft was deleted');
      router.replace('/sobadmin/content/posts');
    } catch (failure) {
      toast.error((failure as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-black tracking-tight">Post</h1>
        <StatusTag status={post.status} />
        <span className="text-xs text-muted-foreground" role="status">
          {SAVE_STATE[state]}
        </span>
      </div>

      {post.last_error && <Problem>{post.last_error}</Problem>}
      {post.review_note && (
        <div className="rounded-lg border border-amber-600/35 bg-amber-500/15 px-3 py-2 text-sm">
          <p className="font-semibold">Changes asked</p>
          <p className="whitespace-pre-line break-words">{post.review_note}</p>
        </div>
      )}
      {state === 'failed' && (
        <Problem
          action={
            problem?.status === 409 ? (
              <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => void onMoved()}>
                Load their version
              </Button>
            ) : (
              <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => void save().catch(() => {})}>
                Save again
              </Button>
            )
          }
        >
          {problem?.status === 409
            ? 'Someone else changed this post. Copy the words you want to keep before you load their version.'
            : problem?.message}
        </Problem>
      )}

      <fieldset
        // While a step is on its way, nothing may change under it.
        disabled={busy}
        className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:items-start"
      >
        <div className="space-y-4">
          <div className="mx-auto w-full max-w-[13rem] overflow-hidden rounded-2xl border border-border bg-black sm:max-w-[19rem]">
            {video ? (
              <MediaView ref={player} file={video} className="aspect-[9/16] w-full" />
            ) : media.length ? (
              <Photos photos={media} />
            ) : (
              <button
                type="button"
                onClick={() => setPicking('media')}
                className="flex aspect-[9/16] w-full flex-col items-center justify-center gap-2 bg-muted text-center text-sm font-semibold hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <Plus className="h-8 w-8" aria-hidden />
                Choose the video or photos
              </button>
            )}
          </div>

          {content.media_ids.length > 0 && (
            <div className="mx-auto flex max-w-[19rem] flex-wrap gap-2">
              <Button type="button" variant="outline" className="h-11 flex-1 md:h-9" onClick={() => setPicking('media')}>
                {video ? 'Change video' : 'Change photos'}
              </Button>
              {media[0] && (
                <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={() => setOpenFile(media[0].id)}>
                  File details
                </Button>
              )}
            </div>
          )}

          {video && (
            <Cover
              video={video}
              cover={cover}
              chosen={content.cover_asset_id !== null || content.cover_ms !== null}
              at={content.cover_ms}
              onMove={(ms) => {
                change({ cover_ms: ms });
                if (player.current) {
                  player.current.pause();
                  player.current.currentTime = ms / 1000;
                }
              }}
              onPhoto={() => setPicking('cover')}
              onClear={() => change({ cover_asset_id: null, cover_ms: null })}
            />
          )}
        </div>

        <div className="min-w-0 space-y-8">
          <Section title="Where">
            {notConnected && <Problem>{notConnected}</Problem>}
            {!connected && !notConnected && <p className="text-sm text-muted-foreground">Loading the accounts...</p>}
            <ul className="grid gap-2 sm:grid-cols-2">
              {accounts.map((account) => {
                const on = content.platforms.some((target) => target.accountId === account.id);
                return (
                  <li key={account.id}>
                    <button
                      type="button"
                      aria-pressed={on}
                      disabled={!account.usable && !on}
                      onClick={() =>
                        change({
                          platforms: on
                            ? content.platforms.filter((target) => target.accountId !== account.id)
                            : [...content.platforms, newTarget(account.platform, account.id)].sort(byPlatform),
                        })
                      }
                      className={cn(
                        'flex min-h-14 w-full items-center gap-3 rounded-xl border bg-card px-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60',
                        on ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-primary/60'
                      )}
                    >
                      <PlatformIcon platform={account.platform} className="h-5 w-5" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{platformName(account.platform)}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {account.usable ? account.name : 'Reconnect it in Zernio'}
                        </span>
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-full border',
                          on ? 'border-primary bg-primary text-primary-foreground' : 'border-border'
                        )}
                      >
                        {on && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {connected &&
              content.platforms
                .filter((target) => !accountName(target.accountId))
                .map((target) => (
                  <Problem
                    key={target.accountId}
                    action={
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          change({ platforms: content.platforms.filter((other) => other.accountId !== target.accountId) })
                        }
                      >
                        Leave it out
                      </Button>
                    }
                  >
                    The {platformName(target.platform)} account of this post is no longer connected.
                  </Problem>
                ))}
          </Section>

          <Section title="Words">
            <div className="space-y-1.5">
              <Label htmlFor="post-title">Title</Label>
              <Input
                id="post-title"
                value={content.title}
                maxLength={300}
                className="h-11"
                onChange={(event) => change({ title: event.target.value })}
              />
              <Count
                text={content.title}
                limit={TITLE_LIMIT}
                hint="Shown on YouTube and Facebook Reels, and used to name the post here."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="post-caption">Caption</Label>
              <Textarea
                id="post-caption"
                value={content.caption}
                rows={8}
                onChange={(event) => change({ caption: event.target.value })}
              />
              <Count
                text={content.caption}
                limit={Math.min(
                  ...content.platforms
                    .filter((target) => target.caption === null)
                    .map((target) => PLATFORMS[target.platform].captionLimit),
                  PLATFORMS.facebook.captionLimit
                )}
                hint="Hashtags go in here too."
              />
            </div>
            {content.platforms.map((target) => (
              <OwnCaption
                key={target.accountId}
                target={target}
                shared={content.caption}
                onChange={(caption) => changeTarget(target.accountId, { caption })}
              />
            ))}
          </Section>

          <Section title="When" aside="Toronto time">
            <Chips
              label="When should it go out?"
              options={[
                { value: 'now', label: 'As soon as it is approved' },
                { value: 'later', label: 'At a set time' },
              ]}
              value={content.scheduled_for ? 'later' : 'now'}
              onChange={(value) =>
                change({
                  scheduled_for: value === 'now' ? null : suggestTime(addDays(torontoDay(new Date()), 1)).toISOString(),
                })
              }
            />
            {content.scheduled_for && (
              <When value={content.scheduled_for} onChange={(scheduled_for) => change({ scheduled_for })} />
            )}
          </Section>

          <Section title="Footage">
            <p className="text-sm text-muted-foreground">
              Choose the raw clips this was cut from. That checks the clients’ permission and shows later which footage performs.
            </p>
            <ul className="flex flex-wrap gap-2">
              {content.source_ids.map((id) => {
                const file = files.get(id);
                return (
                  <li key={id} className="relative w-20">
                    <button
                      type="button"
                      disabled={!file}
                      onClick={() => setOpenFile(id)}
                      aria-label={file ? `Details of ${file.original_filename}` : 'Deleted file'}
                      className="block aspect-[3/4] w-full overflow-hidden rounded-lg border border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {file ? (
                        <Picture src={file.preview_url} kind={file.kind} />
                      ) : (
                        <span className="text-xs text-muted-foreground">Deleted</span>
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={`Leave out ${file?.original_filename ?? 'the deleted file'}`}
                      onClick={() => change({ source_ids: content.source_ids.filter((other) => other !== id) })}
                      // The button is larger than it looks, for thumbs.
                      className="group absolute -right-4 -top-4 flex h-11 w-11 items-center justify-center focus-visible:outline-none"
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-popover group-hover:border-primary group-focus-visible:ring-2 group-focus-visible:ring-ring">
                        <X className="h-3.5 w-3.5" aria-hidden />
                      </span>
                    </button>
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  onClick={() => setPicking('sources')}
                  className="flex aspect-[3/4] w-20 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-xs font-semibold hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Plus className="h-5 w-5" aria-hidden />
                  Clips
                </button>
              </li>
            </ul>
            {Array.from(jobs, ([id, file]) => (
              <JobPermission
                key={id}
                job={{ id, number: file.job_number ?? 'this job' }}
                allowed={file.consent}
                canChange
                onChanged={(consent) =>
                  know(
                    Array.from(files.values())
                      .filter((one) => one.job_id === id)
                      .map((one) => ({ ...one, consent }))
                  )
                }
              />
            ))}
            {strangers.length > 0 && (
              <div className="space-y-2 rounded-lg border border-border p-3 text-sm">
                <p>
                  Not linked to a job:{' '}
                  {strangers.map((file, index) => (
                    <span key={file.id}>
                      {index > 0 && ', '}
                      <button
                        type="button"
                        className="break-all font-semibold underline underline-offset-4"
                        onClick={() => setOpenFile(file.id)}
                      >
                        {file.original_filename}
                      </button>
                    </span>
                  ))}
                  . Open a file to link its job.
                </p>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <Checkbox
                    className="h-5 w-5"
                    checked={content.no_client_footage}
                    onCheckedChange={(checked) => change({ no_client_footage: checked === true })}
                  />
                  This footage shows no client’s property.
                </label>
              </div>
            )}
          </Section>

          {tiktok && (
            <Section title="On TikTok">
              {(
                [
                  ['comments', 'Allow comments'],
                  ...(video
                    ? ([
                        ['duets', 'Allow duets'],
                        ['stitches', 'Allow stitches'],
                      ] as const)
                    : []),
                  ['ownBrand', 'This post promotes Sea of Blue'],
                ] as const
              ).map(([name, label]) => (
                <div key={name} className="flex min-h-11 items-center gap-3">
                  <Switch
                    id={`tiktok-${name}`}
                    checked={tiktok.tiktok?.[name] ?? name !== 'ownBrand'}
                    onCheckedChange={(on) =>
                      changeTarget(tiktok.accountId, {
                        tiktok: { comments: true, duets: true, stitches: true, ownBrand: false, ...tiktok.tiktok, [name]: on },
                      })
                    }
                  />
                  <Label htmlFor={`tiktok-${name}`} className="leading-snug">
                    {label}
                    {name === 'ownBrand' && (
                      <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                        TikTok asks for this when a video advertises your own business, and labels it “Promotional content”.
                      </span>
                    )}
                  </Label>
                </div>
              ))}
            </Section>
          )}
        </div>
      </fieldset>

      {/* Always at the lower edge of the screen: the margins undo the padding of the admin pages, and need "!" against space-y. */}
      <div className="bottom-bar os-glass-popover sticky bottom-0 z-20 -mx-4 !-mb-4 border-t border-border bg-popover shadow-lg md:mx-0 md:!-mb-6 md:rounded-t-xl md:border-x lg:!-mb-8">
        <div className="space-y-2 p-3 max-md:px-4">
          {problems.length > 0 && (
            <details className="text-sm" open={problems.length <= 2}>
              <summary className="cursor-pointer font-semibold">
                {problems.length === 1 ? 'One thing is missing' : `${problems.length} things are missing`}
              </summary>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
                {problems.map((one) => (
                  <li key={one}>{one}</li>
                ))}
              </ul>
            </details>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger ref={menu} asChild>
                <Button type="button" size="icon" variant="ghost" className="mr-auto h-11 w-11" aria-label="More">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="top">
                <DropdownMenuItem className="min-h-11" onSelect={duplicate}>
                  <Copy className="h-4 w-4" /> Duplicate
                </DropdownMenuItem>
                <DropdownMenuItem className="min-h-11" onSelect={() => setAsking('delete')}>
                  <Trash2 className="h-4 w-4" /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {post.status === 'in_review' ? (
              <Button type="button" variant="outline" className="h-11" disabled={busy} onClick={() => setAsking('changes')}>
                Ask for changes
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="h-11"
                disabled={busy}
                onClick={() => step({ action: 'submit' }, 'It now waits for approval')}
              >
                Ask for approval
              </Button>
            )}
            <Button type="button" className="h-11" disabled={busy || problems.length > 0} onClick={() => setAsking('approve')}>
              {busy && <Loader2 className="animate-spin" />}
              <span>
                Approve<span className="max-sm:sr-only"> and {content.scheduled_for ? 'schedule' : 'post'}</span>
              </span>
            </Button>
          </div>
        </div>
      </div>

      {asking === 'approve' && (
        <ApproveDialog
          content={content}
          pictures={cover ? [cover, ...media] : media}
          accountName={accountName}
          onClose={() => setAsking(null)}
          onApprove={approve}
        />
      )}

      <Dialog open={asking === 'changes'} onOpenChange={(open) => !open && setAsking(null)}>
        <DialogContent {...focusAfterChanges}>
          <DialogHeader>
            <DialogTitle>What should change?</DialogTitle>
            <DialogDescription>The note stays on the post until it is sent for approval again.</DialogDescription>
          </DialogHeader>
          <Textarea
            aria-label="What should change"
            rows={5}
            maxLength={1000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={() => setAsking(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              className="h-11 md:h-9"
              disabled={busy || !note.trim()}
              onClick={async () => {
                setAsking(null);
                await step({ action: 'request_changes', note: note.trim() }, 'The note is on the post');
              }}
            >
              Ask for changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={asking === 'delete'} onOpenChange={(open) => !open && setAsking(null)}>
        <DialogContent {...focusAfterDelete}>
          <DialogHeader>
            <DialogTitle>Delete this draft?</DialogTitle>
            <DialogDescription>Its words and settings are gone for good. The files stay in the library.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={() => setAsking(null)}>
              Keep it
            </Button>
            <Button type="button" className="h-11 bg-red-700 text-white hover:bg-red-800 md:h-9" disabled={busy} onClick={remove}>
              Delete the draft
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {picking === 'media' && (
        <FilePicker
          title="What do you want to post?"
          hint="One finished video, or up to 10 photos in the order you press them."
          stage="final"
          initial={media}
          pick={forPost}
          onClose={() => setPicking(null)}
          onDone={(chosen) => {
            know(chosen);
            const sameVideo = video && chosen[0]?.id === video.id;
            change({
              media_ids: chosen.map((file) => file.id),
              ...(sameVideo ? {} : { cover_ms: null, cover_asset_id: null }),
            });
            setPicking(null);
          }}
        />
      )}
      {picking === 'sources' && (
        <FilePicker
          title="Which clips are in it?"
          hint="Press every clip that was used."
          initial={pick(content.source_ids)}
          pick={toggle}
          onClose={() => setPicking(null)}
          onDone={(chosen) => {
            know(chosen);
            change({ source_ids: chosen.map((file) => file.id) });
            setPicking(null);
          }}
        />
      )}
      {picking === 'cover' && (
        <FilePicker
          title="Choose a cover photo"
          hint="It is shown before the video plays. Facebook picks its own."
          kind="image"
          initial={cover ? [cover] : []}
          pick={only}
          onClose={() => setPicking(null)}
          onDone={(chosen) => {
            know(chosen);
            change({ cover_asset_id: chosen[0]?.id ?? null, cover_ms: null });
            setPicking(null);
          }}
        />
      )}
      {openFile && (
        <FileSheet
          id={openFile}
          onClose={() => setOpenFile(null)}
          onChanged={(file) => know([file])}
          onDeleted={(id) => {
            setFiles((current) => new Map(Array.from(current).filter(([other]) => other !== id)));
            setOpenFile(null);
          }}
        />
      )}
    </div>
  );
}

/** Photos of one post side by side, to swipe through like on the platforms. */
export function Photos({ photos }: { photos: LibraryFile[] }) {
  return (
    <ul className="flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto" aria-label="Photos in order">
      {photos.map((photo, index) => (
        <li key={photo.id} className="relative h-full w-full shrink-0 snap-center">
          <MediaView file={photo} className="h-full w-full" />
          {photos.length > 1 && (
            <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-xs font-semibold text-white">
              {index + 1}/{photos.length}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function Count({ text, limit, hint }: { text: string; limit: number; hint: string }) {
  const over = text.length > limit;
  return (
    <p className="flex justify-between gap-3 text-xs text-muted-foreground">
      <span>{hint}</span>
      <span className={cn('shrink-0 tabular-nums', over && 'font-bold text-red-700 [.dark_&]:text-red-300')}>
        {text.length.toLocaleString('en-CA')} / {limit.toLocaleString('en-CA')}
      </span>
    </p>
  );
}

function OwnCaption({
  target,
  shared,
  onChange,
}: {
  target: PostTarget;
  shared: string;
  onChange: (caption: string | null) => void;
}) {
  const id = `caption-${target.accountId}`;
  const name = platformName(target.platform);
  return (
    <div className="space-y-1.5">
      <div className="flex min-h-11 items-center gap-2 text-sm">
        <PlatformIcon platform={target.platform} className="h-4 w-4" />
        {target.caption === null ? (
          <span className="text-muted-foreground">{name}: same caption</span>
        ) : (
          <Label htmlFor={id}>Caption on {name}</Label>
        )}
        <Button
          type="button"
          variant="link"
          className="ml-auto h-11 px-0 text-foreground underline md:h-9"
          onClick={() => onChange(target.caption === null ? shared : null)}
        >
          {target.caption === null ? 'Write its own' : 'Use the shared one'}
        </Button>
      </div>
      {target.caption !== null && (
        <>
          <Textarea id={id} rows={6} value={target.caption} onChange={(event) => onChange(event.target.value)} />
          <Count text={target.caption} limit={PLATFORMS[target.platform].captionLimit} hint={`Only on ${name}.`} />
        </>
      )}
    </div>
  );
}

function When({ value, onChange }: { value: string; onChange: (moment: string) => void }) {
  const day = torontoDay(value);
  const time = torontoTime(value);
  const set = (newDay: string, newTime: string) => {
    // A half-typed date or time is empty; keep the last complete one until then.
    if (newDay && newTime) onChange(fromToronto(newDay, newTime).toISOString());
  };
  return (
    <div className="flex flex-wrap gap-3">
      <div className="space-y-1.5">
        <Label htmlFor="post-day">Day</Label>
        <Input
          id="post-day"
          type="date"
          value={day}
          min={torontoDay(new Date())}
          className="h-11 w-44 [.dark_&]:[color-scheme:dark]"
          onChange={(event) => set(event.target.value, time)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="post-time">Time</Label>
        <Input
          id="post-time"
          type="time"
          value={time}
          className="h-11 w-36 [.dark_&]:[color-scheme:dark]"
          onChange={(event) => set(day, event.target.value)}
        />
      </div>
    </div>
  );
}

function Cover({
  video,
  cover,
  chosen,
  at,
  onMove,
  onPhoto,
  onClear,
}: {
  video: LibraryFile;
  cover: LibraryFile | undefined;
  chosen: boolean;
  at: number | null;
  onMove: (ms: number) => void;
  onPhoto: () => void;
  onClear: () => void;
}) {
  return (
    <div className="mx-auto max-w-[19rem] space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Cover</p>
        {chosen && (
          <Button type="button" variant="link" className="h-11 px-0 text-foreground underline md:h-9" onClick={onClear}>
            Let the platform choose
          </Button>
        )}
      </div>
      {cover ? (
        <div className="flex items-center gap-3">
          <span className="block aspect-[3/4] w-14 overflow-hidden rounded-lg border border-border">
            <Still key={cover.id} file={cover} />
          </span>
          <p className="min-w-0 truncate text-sm">{cover.original_filename}</p>
        </div>
      ) : video.duration_ms ? (
        <label className="block space-y-1 text-xs text-muted-foreground">
          <span>{at === null ? 'Slide to choose the picture shown first' : `The picture at ${formatLength(at)}`}</span>
          <input
            type="range"
            min={0}
            max={video.duration_ms}
            step={100}
            value={at ?? 0}
            onChange={(event) => onMove(Number(event.target.value))}
            className="h-11 w-full accent-primary md:h-6"
          />
        </label>
      ) : null}
      <Button type="button" variant="outline" className="h-11 w-full md:h-9" onClick={onPhoto}>
        {cover ? 'Change cover photo' : 'Use a photo as cover'}
      </Button>
    </div>
  );
}
