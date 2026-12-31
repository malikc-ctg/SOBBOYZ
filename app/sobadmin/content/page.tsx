'use client';

import { useState } from 'react';
import { MediaList } from '@/components/content/MediaList';
import { MediaUploader } from '@/components/content/MediaUploader';

export default function ContentLibraryPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-black tracking-tight">Content Library</h1>
        <p className="text-sm text-muted-foreground">Original videos and photos, stored privately.</p>
      </div>
      <MediaUploader onUploaded={() => setRefreshKey((key) => key + 1)} />
      <MediaList refreshKey={refreshKey} />
    </div>
  );
}
