'use client';

/** Search, filters and the grid of files. Shared by the library page and the file picker. */
import { Loader2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { STAGES, STAGE_NAMES } from '@/lib/content/files';
import type { LibraryFile } from '@/lib/content/library';
import { cn } from '@/lib/utils';
import { Chips } from './fields';
import { Empty, FILE_GRID, FileCard, Problem } from './parts';
import type { useLibrary } from './useLibrary';

const STAGE_OPTIONS = [{ value: '', label: 'All' }, ...STAGES.map((stage) => ({ value: stage, label: STAGE_NAMES[stage] }))];
const KIND_OPTIONS = [
  { value: '', label: 'Any type' },
  { value: 'video', label: 'Videos' },
  { value: 'image', label: 'Photos' },
];

export function LibraryFilters({
  text,
  stage,
  kind,
  onText,
  onStage,
  onKind,
}: {
  text: string;
  stage: string;
  kind: string;
  onText: (text: string) => void;
  onStage: (stage: string) => void;
  /** Left out where only one kind makes sense. */
  onKind?: (kind: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={text}
          onChange={(event) => onText(event.target.value)}
          placeholder="Job number, client, address, tag or file name"
          aria-label="Search the library"
          className="h-11 pl-9"
        />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <Chips label="Stage" options={STAGE_OPTIONS} value={stage} onChange={onStage} oneRow />
        {onKind && <Chips label="Kind" options={KIND_OPTIONS} value={kind} onChange={onKind} oneRow />}
      </div>
    </div>
  );
}

export function LibraryGrid({
  library,
  onClear,
  chosen,
  empty,
  onPick,
  className = FILE_GRID,
}: {
  library: ReturnType<typeof useLibrary>;
  /** Undoes the search. Given only while one is on, which changes what an empty result means. */
  onClear?: () => void;
  chosen?: LibraryFile[];
  empty: React.ReactNode;
  onPick: (file: LibraryFile) => void;
  className?: string;
}) {
  const { files, total, error, loading, loadingMore, loadMore, reload } = library;
  if (error) {
    return (
      <Problem
        action={
          <Button type="button" size="sm" variant="outline" onClick={reload}>
            Try again
          </Button>
        }
      >
        {error}
      </Problem>
    );
  }
  if (!files) {
    return (
      <div className={className} aria-busy="true" aria-label="Loading the library">
        {Array.from({ length: 12 }, (_, index) => (
          <Skeleton key={index} className="aspect-[3/5] rounded-xl bg-card" />
        ))}
      </div>
    );
  }
  if (!files.length) {
    return (
      <Empty>
        {onClear ? 'Nothing matches this search.' : empty}
        {onClear && (
          <Button type="button" variant="outline" className="mx-auto mt-3 flex h-11 md:h-9" onClick={onClear}>
            Show everything
          </Button>
        )}
      </Empty>
    );
  }

  return (
    <div className={cn('space-y-4 transition-opacity', loading && 'opacity-60')}>
      <ul className={className}>
        {files.map((file) => {
          const place = chosen?.findIndex((other) => other.id === file.id) ?? -1;
          return (
            <li key={file.id} className="min-w-0">
              <FileCard
                file={file}
                chosen={chosen ? place >= 0 : undefined}
                mark={chosen && chosen.length > 1 ? place + 1 : undefined}
                onClick={() => onPick(file)}
              />
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-center gap-3 text-sm text-muted-foreground">
        <span aria-live="polite">
          {files.length} of {total}
        </span>
        {files.length < total && (
          <Button type="button" variant="outline" className="h-11 md:h-9" disabled={loadingMore} onClick={loadMore}>
            {loadingMore && <Loader2 className="animate-spin" />} Show more
          </Button>
        )}
      </div>
    </div>
  );
}
