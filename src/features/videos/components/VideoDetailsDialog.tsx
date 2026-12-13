import { ExternalLink, Video } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CatalogVideoItem } from '@/api/contracts/catalog';
import {
  DraftStatusBadge,
  PublishedStatusBadge,
  UnknownStatusBadge,
} from '@/components/learning/CatalogComponents';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert } from '@/components/ui/Feedback';
import { validateSafeMediaUrl } from '@/utils/videoUrl';

export interface VideoDetailsDialogProps {
  video: CatalogVideoItem | null;
  folderName: string;
  onClose: () => void;
}

export function VideoDetailsDialog({ video, folderName, onClose }: VideoDetailsDialogProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [video?.id, video?.thumbnailUrl]);

  const urlCheck = video?.videoUrl ? validateSafeMediaUrl(video.videoUrl) : null;
  const thumbCheck = video?.thumbnailUrl ? validateSafeMediaUrl(video.thumbnailUrl) : null;

  return (
    <Dialog
      open={Boolean(video)}
      onClose={onClose}
      title={video ? video.title : 'Video Details'}
      description="Read-only video metadata and publication status."
      footer={
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      {video ? (
        <div className="space-y-4">
          <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-muted">
            {thumbCheck?.valid && !imgFailed ? (
              <img
                src={thumbCheck.normalizedUrl}
                alt={video.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <Video className="h-10 w-10 text-muted-foreground" aria-hidden="true" />
            )}
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Video ID</dt>
              <dd className="mt-0.5 font-medium text-foreground">{video.id}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Publication Status</dt>
              <dd className="mt-0.5">
                {video.status === 'published' ? (
                  <PublishedStatusBadge />
                ) : video.status === 'draft' ? (
                  <DraftStatusBadge />
                ) : (
                  <UnknownStatusBadge />
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Folder</dt>
              <dd className="mt-0.5 font-medium text-foreground">{folderName}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Owner</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {video.owner ?? 'Not specified'}
              </dd>
            </div>
          </dl>

          <div className="rounded-lg border border-border bg-surface-muted p-3 text-xs">
            <div className="font-medium text-muted-foreground">Source URL</div>
            {urlCheck?.valid ? (
              <a
                href={urlCheck.normalizedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-flex items-center gap-1 break-all font-medium text-primary hover:underline"
              >
                {urlCheck.normalizedUrl}
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            ) : (
              <div className="mt-1 text-muted-foreground">
                {video.videoUrl ? 'Invalid or unsafe URL' : 'Unavailable'}
              </div>
            )}
          </div>

          {video.status === 'draft' ? (
            <Alert variant="info" title="Draft status">
              This video remains in draft until at least one MCQ is attached in the MCQ manager.
            </Alert>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
}
