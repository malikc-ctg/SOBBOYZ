'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MediaList } from '@/components/content/MediaList';
import { MediaUploader } from '@/components/content/MediaUploader';

/** Full-quality videos and photos for one job. */
export function JobMedia({ jobId }: { jobId: string }) {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-bold">Videos and photos</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <MediaUploader jobId={jobId} onUploaded={() => setRefreshKey((key) => key + 1)} />
        <MediaList jobId={jobId} refreshKey={refreshKey} />
      </CardContent>
    </Card>
  );
}
