'use client';

import { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { formatBytes, type Stage } from '@/lib/content/files';
import { JobPicker, StageChips, TagInput, type JobChoice } from './fields';
import { usable, useUploads } from './uploads';
import { useFocusReturn } from './useFocusReturn';

/** Opens the upload window, also when files are dropped anywhere on the page. */
export function UploadButton(props: ButtonProps) {
  const { add } = useUploads();
  const input = useRef<HTMLInputElement>(null);
  const focus = useFocusReturn();
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [job, setJob] = useState<JobChoice | null>(null);
  const [stage, setStage] = useState<Stage | null>(null);
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => {
    const over = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
    };
    const drop = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      const dropped = usable(event.dataTransfer.files);
      if (!dropped.length) return;
      setFiles(dropped);
      setOpen(true);
    };
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
    };
  }, []);

  const start = () => {
    add(files, { jobId: job?.id ?? null, stage: stage!, tags });
    // The next batch starts from nothing, so that it cannot end up at this job by mistake.
    setOpen(false);
    setFiles([]);
    setJob(null);
    setStage(null);
    setTags([]);
  };

  const size = files.reduce((sum, file) => sum + file.size, 0);

  return (
    <>
      <Button type="button" variant="outline" className="h-11 md:h-9" {...props} onClick={() => setOpen(true)}>
        <Upload /> Upload
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent {...focus}>
          <DialogHeader>
            <DialogTitle>Upload footage</DialogTitle>
            <DialogDescription>Originals are stored privately, in full quality.</DialogDescription>
          </DialogHeader>

          <input
            ref={input}
            type="file"
            accept="video/*,image/*"
            multiple
            className="hidden"
            data-testid="content-file-input"
            onChange={(event) => {
              setFiles(usable(event.target.files));
              event.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-muted/40 p-4 text-center hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="text-sm font-semibold">
              {files.length
                ? `${files.length} ${files.length === 1 ? 'file' : 'files'}, ${formatBytes(size)}`
                : 'Choose videos or photos'}
            </span>
            <span className="text-xs text-muted-foreground">
              {files.length ? 'Choose others' : 'or drop them anywhere on this page'}
            </span>
          </button>

          <StageChips value={stage} onChange={setStage} showLabel />
          <div className="space-y-1.5">
            <Label htmlFor="upload-job">Job</Label>
            <JobPicker id="upload-job" value={job} onChange={setJob} none="Not from a client’s job" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="upload-tags">Tags (optional)</Label>
            <TagInput id="upload-tags" value={tags} onChange={setTags} />
          </div>
          <p className="text-xs text-muted-foreground">
            If an upload is interrupted, choose the same file again and it continues where it stopped. On iPhone, pick from Files:
            the Photo Library can convert a video, which restarts the upload.
          </p>

          <DialogFooter className="gap-2">
            <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" className="h-11 md:h-9" disabled={!files.length || !stage} onClick={start}>
              Start upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
