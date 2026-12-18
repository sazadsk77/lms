import { ChevronRight, Folder, PlayCircle, Video } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Badge, Card, CardContent } from '@/components/ui/DataDisplay';
import { cn } from '@/utils/cn';

export function DraftStatusBadge() {
  return <Badge variant="warning">Draft</Badge>;
}

export function PublishedStatusBadge() {
  return <Badge variant="success">Published</Badge>;
}

export function UnknownStatusBadge() {
  return <Badge variant="outline">Status unavailable</Badge>;
}

export interface FolderCardProps {
  name: string;
  subtitle?: string;
  itemCount?: number;
  onOpen?: () => void;
  actions?: ReactNode;
  showChevron?: boolean;
}

export function FolderCard({ name, subtitle, itemCount, onOpen, actions }: FolderCardProps) {
  const alignClass = subtitle ? 'items-start' : 'items-center';

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className={cn('flex justify-between gap-3', alignClass)}>
        <button
          type="button"
          onClick={onOpen}
          className={cn('flex min-w-0 flex-1 cursor-pointer gap-3 text-left', alignClass)}
        >
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Folder className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-foreground">{name}</div>
            {subtitle ? (
              <div className="truncate text-xs text-muted-foreground">{subtitle}</div>
            ) : null}
            {typeof itemCount === 'number' ? (
              <div className="mt-1 text-xs text-muted-foreground">{itemCount} items</div>
            ) : null}
          </div>
        </button>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </CardContent>
    </Card>
  );
}

export function FolderListItem({
  name,
  subtitle,
  itemCount,
  onOpen,
  actions,
  showChevron = false,
}: FolderCardProps) {
  if (!actions && onOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-left transition-colors hover:border-border-interactive hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <Folder className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate text-sm font-medium text-foreground">{name}</span>
          {subtitle ? (
            <span className="hidden truncate text-xs text-muted-foreground sm:inline">
              {subtitle}
            </span>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {typeof itemCount === 'number' ? (
            <span className="text-xs text-muted-foreground">{itemCount} items</span>
          ) : null}
          {showChevron ? (
            <ChevronRight
              className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
              aria-hidden="true"
            />
          ) : null}
        </span>
      </button>
    );
  }

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
      >
        <Folder className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="truncate text-sm font-medium text-foreground">{name}</span>
        {subtitle ? (
          <span className="hidden truncate text-xs text-muted-foreground sm:inline">
            {subtitle}
          </span>
        ) : null}
        {typeof itemCount === 'number' ? (
          <span className="ml-auto text-xs text-muted-foreground">{itemCount} items</span>
        ) : null}
      </button>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}

export interface FolderBreadcrumbSegment {
  id: number;
  name: string;
}

export function FolderBreadcrumb({
  segments,
  onNavigate,
}: {
  segments: readonly FolderBreadcrumbSegment[];
  onNavigate: (folderId: number) => void;
}) {
  return (
    <nav aria-label="Folder path" className="flex flex-wrap items-center gap-1 text-xs sm:text-sm">
      {segments.map((seg, idx) => {
        const isLast = idx === segments.length - 1;
        return (
          <span key={seg.id} className="inline-flex items-center gap-1">
            {idx > 0 ? (
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            ) : null}
            <button
              type="button"
              disabled={isLast}
              onClick={() => onNavigate(seg.id)}
              className={cn(
                'rounded px-1.5 py-0.5',
                isLast
                  ? 'font-semibold text-foreground'
                  : 'cursor-pointer text-muted-foreground hover:bg-surface-muted hover:text-foreground',
              )}
            >
              {seg.name}
            </button>
          </span>
        );
      })}
    </nav>
  );
}

export interface VideoPresentationProps {
  title: string;
  sourceLabel?: string;
  status: 'draft' | 'published' | 'unknown';
  hideStatusBadge?: boolean;
  thumbnailUrl?: string | null;
  onPlay?: () => void;
  actions?: ReactNode;
}

export function VideoCard({
  title,
  sourceLabel = 'Video URL',
  status,
  hideStatusBadge = false,
  thumbnailUrl,
  onPlay,
  actions,
}: VideoPresentationProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <button
        type="button"
        onClick={onPlay}
        aria-label={`Inspect ${title}`}
        className="relative flex aspect-video w-full cursor-pointer items-center justify-center bg-surface-muted"
      >
        {thumbnailUrl && !imgFailed ? (
          <img
            src={thumbnailUrl}
            alt={title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <Video className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/20 opacity-0 transition-opacity hover:opacity-100">
          <PlayCircle className="h-10 w-10 text-white" aria-hidden="true" />
        </span>
      </button>
      <CardContent className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="truncate text-sm font-semibold text-foreground">{title}</div>
          {!hideStatusBadge ? (
            <div className="flex flex-wrap items-center gap-2">
              {status === 'published' ? (
                <PublishedStatusBadge />
              ) : status === 'draft' ? (
                <DraftStatusBadge />
              ) : (
                <UnknownStatusBadge />
              )}
              <span className="text-xs text-muted-foreground">{sourceLabel}</span>
            </div>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </CardContent>
    </Card>
  );
}

export function VideoListItem({
  title,
  sourceLabel = 'Video URL',
  status,
  hideStatusBadge = false,
  onPlay,
  actions,
}: VideoPresentationProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3">
      <button
        type="button"
        onClick={onPlay}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
      >
        <PlayCircle className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="truncate text-sm font-medium text-foreground">{title}</span>
        {!hideStatusBadge ? (
          <>
            <span className="hidden text-xs text-muted-foreground sm:inline">{sourceLabel}</span>
            <span className="ml-auto shrink-0">
              {status === 'published' ? (
                <PublishedStatusBadge />
              ) : status === 'draft' ? (
                <DraftStatusBadge />
              ) : (
                <UnknownStatusBadge />
              )}
            </span>
          </>
        ) : null}
      </button>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}
