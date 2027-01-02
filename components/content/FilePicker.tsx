'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { LibraryFile } from '@/lib/content/library';
import { LibraryFilters, LibraryGrid } from './LibraryBrowser';
import { UploadButton } from './UploadButton';
import { useFocusReturn } from './useFocusReturn';
import { useLibrary } from './useLibrary';

/** Chooses files from the library. Mounted only while it is open. */
export function FilePicker({
  title,
  hint,
  initial,
  stage: firstStage = '',
  kind: onlyKind,
  pick,
  onClose,
  onDone,
}: {
  title: string;
  hint: string;
  initial: LibraryFile[];
  stage?: string;
  kind?: 'video' | 'image';
  /** The new choice after pressing a file, which decides what can go together. */
  pick: (chosen: LibraryFile[], file: LibraryFile) => LibraryFile[];
  onClose: () => void;
  onDone: (files: LibraryFile[]) => void;
}) {
  const [chosen, setChosen] = useState(initial);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState(firstStage);
  const [kind, setKind] = useState<string>(onlyKind ?? '');
  const library = useLibrary({ q: query, stage, kind });

  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        {...useFocusReturn()}
        className="flex h-[calc(100dvh-1.5rem)] max-w-5xl flex-col gap-0 overflow-hidden p-0 sm:h-[88dvh] sm:p-0"
      >
        <div className="space-y-3 border-b border-border p-4">
          <div className="pr-10">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription className="mt-1">{hint}</DialogDescription>
          </div>
          <LibraryFilters
            text={text}
            stage={stage}
            kind={kind}
            onText={setText}
            onStage={setStage}
            onKind={onlyKind ? undefined : setKind}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <LibraryGrid
            library={library}
            onClear={
              query || stage || (kind && !onlyKind)
                ? () => {
                    setText('');
                    setQuery('');
                    setStage('');
                    setKind(onlyKind ?? '');
                  }
                : undefined
            }
            chosen={chosen}
            empty="The library is empty. Upload the file first."
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
            onPick={(file) => setChosen(pick(chosen, file))}
          />
        </div>
        <div className="flex items-center gap-2 border-t border-border p-3">
          <UploadButton />
          <span className="ml-auto text-sm text-muted-foreground" aria-live="polite">
            {chosen.length ? `${chosen.length} chosen` : ''}
          </span>
          <Button type="button" className="h-11 md:h-9" onClick={() => onDone(chosen)}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export const toggle = (chosen: LibraryFile[], file: LibraryFile) =>
  chosen.some((other) => other.id === file.id) ? chosen.filter((other) => other.id !== file.id) : [...chosen, file];

export const only = (chosen: LibraryFile[], file: LibraryFile) => (chosen[0]?.id === file.id ? [] : [file]);

/** What can be posted together: one video, or several photos. */
export const forPost = (chosen: LibraryFile[], file: LibraryFile) =>
  file.kind === 'video'
    ? only(chosen, file)
    : toggle(
        chosen.filter((other) => other.kind === 'image'),
        file
      );
