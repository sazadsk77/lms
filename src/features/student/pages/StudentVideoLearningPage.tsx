import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  PlayCircle,
  ShieldAlert,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import { filterPublishedStudentVideos } from '@/api/contracts/studentLearning';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/DataDisplay';
import { Alert, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import {
  QuizErrorState,
  QuizLoadingState,
  QuizRunner,
} from '@/features/quizzes/components/QuizRunner';
import { evaluateStudentCapabilities } from '@/features/student/capabilities';
import {
  useStudentFolderAccessQuery,
  useStudentFolderTreeQuery,
  useStudentIdentity,
  useStudentLearningHomeQuery,
  useStudentRandomQuizQuery,
} from '@/features/student/hooks/useStudentLearningQueries';
import { useStudentTheme } from '@/features/student/themes/studentThemeContext';
import { cn } from '@/utils/cn';
import { toYouTubeEmbedUrl, validateSafeMediaUrl } from '@/utils/videoUrl';

const DIRECT_VIDEO_EXT_RE = /\.(mp4|webm|ogg|m4v)(\?.*)?$/i;

export function StudentVideoLearningPage() {
  const { videoId: rawVideoId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const identity = useStudentIdentity();
  const { theme } = useStudentTheme();

  const parsedVideoId = Number(rawVideoId);
  const videoId = Number.isInteger(parsedVideoId) && parsedVideoId > 0 ? parsedVideoId : null;

  const rawFolderId = searchParams.get('folder_id');
  const parsedFolderId = rawFolderId !== null ? Number(rawFolderId) : NaN;
  const isTopLevelVideo = parsedFolderId === 0;
  const folderId = Number.isInteger(parsedFolderId) && parsedFolderId > 0 ? parsedFolderId : null;

  const [quizOpen, setQuizOpen] = useState(false);
  const [quizDrawKey, setQuizDrawKey] = useState(1);
  const [videoPlaybackError, setVideoPlaybackError] = useState<string | null>(null);

  const accessQuery = useStudentFolderAccessQuery(
    folderId,
    Boolean(identity && videoId && folderId),
  );
  const folderAccessAllowed = Boolean(folderId && accessQuery.data?.allowed === true);

  const treeQuery = useStudentFolderTreeQuery(
    folderId,
    folderAccessAllowed,
    Boolean(identity && videoId && folderId),
  );
  const homeQuery = useStudentLearningHomeQuery(Boolean(identity && videoId && isTopLevelVideo));

  const authorizedVideos = useMemo(() => {
    if (folderId && treeQuery.data) {
      return filterPublishedStudentVideos(treeQuery.data.videos);
    }
    if (isTopLevelVideo && homeQuery.data) {
      return filterPublishedStudentVideos(homeQuery.data.topLevelVideos);
    }
    return [];
  }, [folderId, isTopLevelVideo, treeQuery.data, homeQuery.data]);

  const currentIndex = useMemo(
    () => (videoId ? authorizedVideos.findIndex((v) => v.id === videoId) : -1),
    [authorizedVideos, videoId],
  );
  const currentVideo = currentIndex >= 0 ? authorizedVideos[currentIndex]! : null;
  const prevVideo = currentIndex > 0 ? authorizedVideos[currentIndex - 1]! : null;
  const nextVideo =
    currentIndex >= 0 && currentIndex < authorizedVideos.length - 1
      ? authorizedVideos[currentIndex + 1]!
      : null;

  const hasFolderAuthorization = isTopLevelVideo ? Boolean(homeQuery.data) : folderAccessAllowed;
  const capabilities = evaluateStudentCapabilities({
    role: identity ? 'student' : null,
    userId: identity?.userId ?? null,
    studentId: identity?.studentId ?? null,
    schoolId: identity?.schoolId ?? null,
    folderAccessAllowed: hasFolderAuthorization,
    videoPublished: currentVideo?.status === 'published',
  });

  const quizQuery = useStudentRandomQuizQuery({
    videoId,
    drawKey: quizDrawKey,
    enabled: quizOpen && capabilities.canRequestQuiz,
  });

  if (!identity || !videoId || (!folderId && !isTopLevelVideo)) {
    return (
      <ErrorState
        title="Video Authorization Required"
        message="A valid student session, video identifier, and authorized folder context are required."
      />
    );
  }

  if (
    (folderId &&
      (accessQuery.isLoading ||
        accessQuery.isFetching ||
        (folderAccessAllowed && treeQuery.isLoading))) ||
    (isTopLevelVideo && homeQuery.isLoading)
  ) {
    return (
      <div className="space-y-4" aria-label="Validating video access">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="aspect-video w-full" />
      </div>
    );
  }

  if (folderId && !folderAccessAllowed) {
    if (accessQuery.data?.isError) {
      return (
        <ErrorState
          title="Unable to Verify Video Access"
          message={accessQuery.data.reason ?? 'A network or server error prevented verification.'}
          onRetry={() => void accessQuery.refetch()}
        />
      );
    }
    return (
      <EmptyState
        icon={<ShieldAlert className="h-8 w-8 text-destructive" />}
        title="Video Access Denied"
        description={
          accessQuery.data?.reason ??
          'You are not authorized to access this lesson or access could not be verified.'
        }
        action={
          <Link
            to="/student/learning"
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Back to My Learning
          </Link>
        }
      />
    );
  }

  if ((folderId && treeQuery.isError) || (isTopLevelVideo && homeQuery.isError)) {
    const err = folderId ? treeQuery.error : homeQuery.error;
    return (
      <ErrorState
        title="Unable to Load Lesson"
        message={normalizeApiError(err).message}
        onRetry={() => void (folderId ? treeQuery.refetch() : homeQuery.refetch())}
      />
    );
  }

  if (!currentVideo || !capabilities.canPlayVideo) {
    return (
      <EmptyState
        icon={<PlayCircle className="h-8 w-8 text-muted-foreground" />}
        title="Lesson Unavailable"
        description="This video is either not published or not available in the authorized folder."
        action={
          <Link
            to={folderId ? `/student/learning/folders/${folderId}` : '/student/learning'}
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Return to Folder
          </Link>
        }
      />
    );
  }

  const rawUrl = currentVideo.videoUrl ?? '';
  const urlValidation = validateSafeMediaUrl(rawUrl);
  const youtubeEmbedUrl =
    urlValidation.valid && urlValidation.isYouTube
      ? toYouTubeEmbedUrl(urlValidation.normalizedUrl)
      : null;
  const isHttpsPage = typeof window !== 'undefined' && window.location?.protocol === 'https:';
  const isBlockedMixedContent = urlValidation.isHttpOnly && isHttpsPage;
  const isDirectMedia =
    urlValidation.valid &&
    !urlValidation.isYouTube &&
    !isBlockedMixedContent &&
    DIRECT_VIDEO_EXT_RE.test(urlValidation.normalizedUrl);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            to={folderId ? `/student/learning/folders/${folderId}` : '/student/learning'}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {folderId
              ? (treeQuery.data?.breadcrumbs?.[treeQuery.data.breadcrumbs.length - 1]?.name ??
                `Folder #${folderId}`)
              : 'My Learning'}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className={cn('tracking-tight text-foreground', theme.headingScaleClass)}>
              {currentVideo.title}
            </h1>
          </div>
        </div>

        <Button
          type="button"
          variant={quizOpen ? 'outline' : 'primary'}
          size="sm"
          onClick={() => setQuizOpen((prev) => !prev)}
          leftIcon={<HelpCircle className="h-4 w-4" aria-hidden="true" />}
        >
          {quizOpen ? 'Hide Practice Quiz' : 'Practice Quiz'}
        </Button>
      </div>

      {/* Secure Video Playback Surface */}
      <Card>
        <CardContent className="p-4">
          {!urlValidation.valid ? (
            <Alert variant="destructive" title="Unsafe or Invalid Video URL">
              {urlValidation.reason ?? 'This lesson URL cannot be played safely.'}
            </Alert>
          ) : isBlockedMixedContent ? (
            <Alert variant="warning" title="Insecure HTTP Media Blocked">
              This lesson uses an unencrypted http:// URL which cannot be embedded on an HTTPS page.
            </Alert>
          ) : youtubeEmbedUrl ? (
            <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
              <iframe
                src={youtubeEmbedUrl}
                title={currentVideo.title}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : isDirectMedia ? (
            <div className="space-y-2">
              {videoPlaybackError ? (
                <Alert variant="destructive" title="Video Playback Failed">
                  {videoPlaybackError}
                </Alert>
              ) : (
                <video
                  controls
                  preload="metadata"
                  className="aspect-video w-full rounded-lg bg-black"
                  src={urlValidation.normalizedUrl}
                  onError={() =>
                    setVideoPlaybackError(
                      'Unable to play this external media file in your browser.',
                    )
                  }
                >
                  Your browser does not support native video playback.
                </video>
              )}
            </div>
          ) : (
            <Alert variant="info" title="External Video Resource">
              <div className="space-y-2">
                <p>
                  This external educational video source cannot be embedded directly inside the
                  lesson player.
                </p>
                <a
                  href={urlValidation.normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline"
                >
                  Open External Lesson
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Authorized Previous / Next Lesson Navigation */}
      {prevVideo || nextVideo ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {prevVideo ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
              onClick={() =>
                navigate(`/student/learning/videos/${prevVideo.id}?folder_id=${folderId ?? 0}`)
              }
            >
              Previous: {prevVideo.title}
            </Button>
          ) : (
            <span />
          )}
          {nextVideo ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
              onClick={() =>
                navigate(`/student/learning/videos/${nextVideo.id}?folder_id=${folderId ?? 0}`)
              }
            >
              Next: {nextVideo.title}
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* Randomized Non-Repeating 5-Question Practice Quiz */}
      {quizOpen ? (
        <Card>
          <CardContent className="space-y-4 p-5">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Practice Quiz</h2>
              <p className="text-xs text-muted-foreground">
                Up to 5 randomized non-repeating questions for this lesson. Temporary practice mode
                only.
              </p>
            </div>

            {quizQuery.isLoading || quizQuery.isFetching ? (
              <QuizLoadingState />
            ) : quizQuery.isError ? (
              <QuizErrorState
                message={normalizeApiError(quizQuery.error).message}
                onRetry={() => void quizQuery.refetch()}
              />
            ) : quizQuery.data ? (
              <QuizRunner
                key={`${videoId}-${quizDrawKey}`}
                questions={quizQuery.data.mcqs}
                poolReset={quizQuery.data.poolReset}
                isDrawingNewQuiz={quizQuery.isFetching}
                onNewQuizDraw={() => setQuizDrawKey((k) => k + 1)}
              />
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
