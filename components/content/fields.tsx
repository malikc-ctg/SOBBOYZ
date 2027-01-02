'use client';

/** What a file is: its stage, its job and its tags. */
import { useEffect, useId, useState } from 'react';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { api } from '@/lib/content/api';
import { STAGES, STAGE_NAMES, cleanTags, type Stage } from '@/lib/content/files';
import { formatDay } from '@/lib/content/time';
import { cn } from '@/lib/utils';

/** One choice out of a few, as a row of chips. */
export function Chips<Value extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
  showLabel = false,
  oneRow = false,
}: {
  label: string;
  options: { value: Value; label: React.ReactNode }[];
  value: Value | null;
  onChange: (value: Value) => void;
  disabled?: boolean;
  showLabel?: boolean;
  /** On a phone: one row to swipe through, from edge to edge of the page, instead of several. */
  oneRow?: boolean;
}) {
  const name = useId();
  return (
    <fieldset disabled={disabled} className="min-w-0 max-w-full">
      <legend className={showLabel ? 'mb-1.5 text-sm font-medium' : 'sr-only'}>{label}</legend>
      <div
        className={cn(
          'flex flex-wrap gap-1.5',
          oneRow && 'max-md:-mx-4 max-md:-my-1 max-md:flex-nowrap max-md:overflow-x-auto max-md:px-4 max-md:py-1'
        )}
      >
        {options.map((option) => (
          <label key={option.value} className={cn('relative shrink-0', disabled ? 'opacity-60' : 'cursor-pointer')}>
            <input
              type="radio"
              name={name}
              className="peer sr-only"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-medium transition-colors hover:border-primary/60 peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background md:min-h-9">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const STAGE_OPTIONS = STAGES.map((stage) => ({ value: stage, label: STAGE_NAMES[stage] }));

export function StageChips(props: {
  value: Stage | null;
  onChange: (stage: Stage) => void;
  disabled?: boolean;
  showLabel?: boolean;
}) {
  return <Chips label="What does it show?" options={STAGE_OPTIONS} {...props} />;
}

export interface JobChoice {
  id: string;
  job_number: string;
  customer_name: string | null;
}

interface FoundJob extends JobChoice {
  job_date: string | null;
  service: string | null;
}

export function JobPicker({
  value,
  onChange,
  disabled,
  id,
  none = 'No job',
}: {
  value: JobChoice | null;
  onChange: (job: JobChoice | null) => void;
  disabled?: boolean;
  id?: string;
  /** What leaving the job out is called. */
  none?: string;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [jobs, setJobs] = useState<FoundJob[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    let current = true;
    const timer = setTimeout(
      () =>
        api<{ jobs: FoundJob[] }>(`/jobs?q=${encodeURIComponent(text)}`)
          .then((answer) => {
            if (!current) return;
            setJobs(answer.jobs);
            setError('');
          })
          .catch((problem: Error) => current && setError(problem.message)),
      text ? 250 : 0
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [open, text]);

  const choose = (job: JobChoice | null) => {
    onChange(job);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="h-11 w-full justify-between font-normal"
        >
          <span className="truncate">{value ? [value.job_number, value.customer_name].filter(Boolean).join(' · ') : none}</span>
          <ChevronsUpDown className="opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <Command shouldFilter={false}>
          <CommandInput
            value={text}
            onValueChange={setText}
            placeholder="Job number, client or address"
            className="text-base md:text-sm"
          />
          <CommandList>
            {error ? (
              <p className="p-4 text-sm">{error}</p>
            ) : (
              <CommandEmpty>{jobs ? 'No job found.' : 'Searching...'}</CommandEmpty>
            )}
            <CommandGroup>
              {!text && (
                <CommandItem value="none" onSelect={() => choose(null)} className="min-h-11">
                  <Check className={value ? 'opacity-0' : ''} /> {none}
                </CommandItem>
              )}
              {jobs?.map((job) => (
                <CommandItem
                  key={job.id}
                  value={job.id}
                  onSelect={() => choose({ id: job.id, job_number: job.job_number, customer_name: job.customer_name })}
                  className="min-h-11"
                >
                  <Check className={value?.id === job.id ? '' : 'opacity-0'} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {[job.job_number, job.customer_name].filter(Boolean).join(' · ')}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[job.job_date && formatDay(job.job_date, { month: 'short', day: 'numeric', year: 'numeric' }), job.service]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/** Words to find a file by. A comma or Enter finishes one. */
export function TagInput({
  value,
  onChange,
  disabled,
  id,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  disabled?: boolean;
  id?: string;
}) {
  const [text, setText] = useState('');
  const add = (typed: string) => {
    const tags = cleanTags([...value, ...typed.split(',')]);
    setText('');
    if (tags.length !== value.length) onChange(tags);
  };
  return (
    <div
      className={cn(
        'flex min-h-11 flex-wrap items-center gap-1.5 rounded-md border border-input px-2 py-1.5 focus-within:ring-1 focus-within:ring-ring',
        disabled && 'opacity-60'
      )}
    >
      {value.map((tag) => (
        <span key={tag} className="inline-flex items-center rounded-full bg-muted pl-2.5 text-xs font-medium">
          {tag}
          {disabled ? (
            <span className="h-6 w-2.5" />
          ) : (
            <button
              type="button"
              aria-label={`Remove tag ${tag}`}
              className="rounded-full p-1.5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => onChange(value.filter((other) => other !== tag))}
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </span>
      ))}
      <input
        id={id}
        value={text}
        disabled={disabled}
        placeholder={value.length ? '' : disabled ? 'No tags' : 'oven, grout, move out'}
        className="h-8 min-w-24 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground md:text-sm"
        onChange={(event) => (event.target.value.includes(',') ? add(event.target.value) : setText(event.target.value))}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            add(text);
          }
          if (event.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => add(text)}
      />
    </div>
  );
}
