'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FileSheet } from '@/components/content/FileSheet';
import { LibraryFilters, LibraryGrid } from '@/components/content/LibraryBrowser';
import { UploadButton } from '@/components/content/UploadButton';
import { PageTitle } from '@/components/content/parts';
import { useLibrary } from '@/components/content/useLibrary';

/** The search is part of the address, so it survives going back and can be shared. */
function setAddress(change: Record<string, string>) {
  const params = new URLSearchParams(window.location.search);
  for (const [name, value] of Object.entries(change)) {
    if (value) params.set(name, value);
    else params.delete(name);
  }
  const search = params.toString();
  window.history.replaceState(null, '', search ? `?${search}` : window.location.pathname);
}

export default function LibraryPage() {
  const params = useSearchParams();
  const read = (name: string) => params.get(name) ?? '';
  const [text, setText] = useState(read('q'));
  const filter = { q: read('q'), stage: read('stage'), kind: read('kind') };
  const library = useLibrary(filter);
  const open = read('file');

  useEffect(() => {
    const timer = setTimeout(() => setAddress({ q: text.trim() }), 250);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div className="space-y-5">
      <PageTitle title="Library" actions={<UploadButton variant="default" />}>
        Every original video and photo, stored privately.
      </PageTitle>
      <LibraryFilters
        text={text}
        stage={filter.stage}
        kind={filter.kind}
        onText={setText}
        onStage={(stage) => setAddress({ stage })}
        onKind={(kind) => setAddress({ kind })}
      />
      <LibraryGrid
        library={library}
        onClear={
          Object.values(filter).some(Boolean)
            ? () => {
                setText('');
                setAddress({ q: '', stage: '', kind: '' });
              }
            : undefined
        }
        empty="Nothing here yet. Upload the first video or photo, or drop files anywhere on this page."
        onPick={(file) => setAddress({ file: file.id })}
      />
      {open && (
        <FileSheet
          key={open}
          id={open}
          onClose={() => setAddress({ file: '' })}
          onChanged={library.replace}
          onDeleted={(id) => {
            library.remove(id);
            setAddress({ file: '' });
          }}
        />
      )}
    </div>
  );
}
