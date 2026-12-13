import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { CatalogVideoItem } from '@/api/contracts/catalog';
import type { McqOptionKey, McqQuestionRecord } from '@/api/contracts/mcqs';
import { MCQCard } from '@/components/learning/AssessmentAndTimetable';
import {
  DraftStatusBadge,
  PublishedStatusBadge,
  UnknownStatusBadge,
} from '@/components/learning/CatalogComponents';
import { Button, IconButton } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, EmptyState, ErrorState, Skeleton, useToast } from '@/components/ui/Feedback';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/NavigationPrimitives';
import type { CatalogCapabilities } from '@/features/catalog/capabilities';
import { McqFormDialog } from '@/features/mcqs/components/McqFormDialog';
import { useMcqBankQuery, useMcqMutations } from '@/features/mcqs/hooks/useMcqQueries';
import { QuizRunner } from '@/features/quizzes/components/QuizRunner';

export interface VideoMcqManagerDialogProps {
  video: CatalogVideoItem | null;
  schoolId: number | null;
  capabilities: CatalogCapabilities;
  onClose: () => void;
}

export function VideoMcqManagerDialog({
  video,
  schoolId,
  capabilities,
  onClose,
}: VideoMcqManagerDialogProps) {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('bank');
  const [formOpen, setFormOpen] = useState(false);
  const [editingMcq, setEditingMcq] = useState<McqQuestionRecord | null>(null);
  const [confirmDeleteSingle, setConfirmDeleteSingle] = useState<McqQuestionRecord | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const bankQuery = useMcqBankQuery(video?.id ?? null, schoolId, Boolean(video));
  const { deleteSingleMcqMutation, deleteVideoMcqsMutation, invalidateMcqsAndCatalog } =
    useMcqMutations(video?.id ?? null, schoolId);

  const mcqs = bankQuery.data?.mcqs ?? [];

  const handleConfirmSingleDelete = async () => {
    if (!confirmDeleteSingle || deleteSingleMcqMutation.isPending) return;
    try {
      const res = await deleteSingleMcqMutation.mutateAsync(confirmDeleteSingle.id);
      addToast({
        title: 'Question deleted',
        description:
          res.videoStatus === 'draft'
            ? 'MCQ deleted. Video reverted to draft status.'
            : 'MCQ deleted.',
        variant: 'success',
      });
      setConfirmDeleteSingle(null);
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (normalized.code === 'NETWORK_ERROR' || normalized.code === 'TIMEOUT') {
        await invalidateMcqsAndCatalog();
      }
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (!video || deleteVideoMcqsMutation.isPending) return;
    try {
      const res = await deleteVideoMcqsMutation.mutateAsync({ video_id: video.id });
      addToast({
        title: 'All questions deleted',
        description:
          res.videoStatus === 'draft'
            ? 'All MCQs removed. Video reverted to draft status.'
            : 'All MCQs removed for this video.',
        variant: 'success',
      });
      setConfirmDeleteAll(false);
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (normalized.code === 'NETWORK_ERROR' || normalized.code === 'TIMEOUT') {
        await invalidateMcqsAndCatalog();
      }
    }
  };

  return (
    <Dialog
      open={Boolean(video)}
      onClose={onClose}
      title={video ? `MCQs — ${video.title}` : 'Video MCQs'}
      description="Manage question bank and preview quiz questions."
      className="max-w-3xl"
      footer={
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      {video ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted p-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-medium text-muted-foreground">Video Status:</span>
              {video.status === 'published' ? (
                <PublishedStatusBadge />
              ) : video.status === 'draft' ? (
                <DraftStatusBadge />
              ) : (
                <UnknownStatusBadge />
              )}
              <span className="text-muted-foreground">
                ({mcqs.length} question{mcqs.length === 1 ? '' : 's'} loaded)
              </span>
            </div>

            {capabilities.canManageMcqs ? (
              <div className="flex flex-wrap items-center gap-2">
                {capabilities.canBulkDeleteMcqs && mcqs.length > 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      deleteVideoMcqsMutation.reset();
                      setConfirmDeleteAll(true);
                    }}
                    leftIcon={
                      <Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                    }
                  >
                    Delete All MCQs
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setEditingMcq(null);
                    setFormOpen(true);
                  }}
                  leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Add Question
                </Button>
              </div>
            ) : null}
          </div>

          {bankQuery.data?.malformedWarning ? (
            <Alert variant="warning" title="Question data warning">
              {bankQuery.data.malformedWarning}
            </Alert>
          ) : null}

          <Tabs defaultValue="bank" value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="bank">Question Bank ({mcqs.length})</TabsTrigger>
              <TabsTrigger value="preview">Local Quiz Preview</TabsTrigger>
            </TabsList>

            <TabsContent value="bank">
              {bankQuery.isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-32 w-full" />
                </div>
              ) : bankQuery.isError ? (
                <ErrorState
                  message={normalizeApiError(bankQuery.error).message}
                  onRetry={() => void bankQuery.refetch()}
                />
              ) : mcqs.length === 0 ? (
                <EmptyState
                  title="No questions yet"
                  description="Add at least one MCQ to publish this draft video on the backend."
                />
              ) : (
                <div className="space-y-3">
                  {mcqs.map((mcq, idx) => {
                    const opts: { label: McqOptionKey; text: string }[] = [
                      { label: 'A', text: mcq.optionA },
                      { label: 'B', text: mcq.optionB },
                    ];
                    if (mcq.optionC) opts.push({ label: 'C', text: mcq.optionC });
                    if (mcq.optionD) opts.push({ label: 'D', text: mcq.optionD });

                    return (
                      <MCQCard
                        key={mcq.id}
                        index={idx + 1}
                        question={mcq.question}
                        options={opts}
                        {...(mcq.correctOption ? { correctOption: mcq.correctOption } : {})}
                        {...(mcq.explanation ? { explanation: mcq.explanation } : {})}
                        actions={
                          capabilities.canManageMcqs ? (
                            <div className="flex items-center gap-1">
                              <IconButton
                                aria-label={`Edit question ${idx + 1}`}
                                onClick={() => {
                                  setEditingMcq(mcq);
                                  setFormOpen(true);
                                }}
                                icon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                              />
                              <IconButton
                                aria-label={`Delete question ${idx + 1}`}
                                onClick={() => {
                                  deleteSingleMcqMutation.reset();
                                  setConfirmDeleteSingle(mcq);
                                }}
                                icon={
                                  <Trash2
                                    className="h-3.5 w-3.5 text-destructive"
                                    aria-hidden="true"
                                  />
                                }
                              />
                            </div>
                          ) : undefined
                        }
                      />
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="preview">
              <QuizRunner questions={mcqs} isPreview />
            </TabsContent>
          </Tabs>

          <McqFormDialog
            open={formOpen}
            videoId={video.id}
            schoolId={schoolId}
            editingMcq={editingMcq}
            onClose={() => {
              setFormOpen(false);
              setEditingMcq(null);
            }}
          />

          <Dialog
            open={Boolean(confirmDeleteSingle)}
            onClose={() => setConfirmDeleteSingle(null)}
            title="Delete Question"
            description="Confirm deletion of this MCQ."
            footer={
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDeleteSingle(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  isLoading={deleteSingleMcqMutation.isPending}
                  disabled={deleteSingleMcqMutation.isPending}
                  onClick={() => void handleConfirmSingleDelete()}
                >
                  Confirm Delete Question
                </Button>
              </div>
            }
          >
            {confirmDeleteSingle ? (
              <div className="space-y-3 text-sm">
                {deleteSingleMcqMutation.error ? (
                  <Alert variant="destructive" title="Deletion failed">
                    {normalizeApiError(deleteSingleMcqMutation.error).message}
                  </Alert>
                ) : null}
                <p>
                  Delete question: <strong>{confirmDeleteSingle.question}</strong>?
                </p>
                {mcqs.length === 1 ? (
                  <Alert variant="warning" title="Last question warning">
                    Deleting the final MCQ may revert the video back to Draft status on the backend.
                  </Alert>
                ) : null}
              </div>
            ) : null}
          </Dialog>

          <Dialog
            open={confirmDeleteAll}
            onClose={() => setConfirmDeleteAll(false)}
            title="Delete All Video MCQs"
            description="Remove all MCQs associated with this video."
            footer={
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setConfirmDeleteAll(false)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  isLoading={deleteVideoMcqsMutation.isPending}
                  disabled={deleteVideoMcqsMutation.isPending}
                  onClick={() => void handleConfirmBulkDelete()}
                >
                  Confirm Delete All MCQs
                </Button>
              </div>
            }
          >
            <div className="space-y-3 text-sm">
              {deleteVideoMcqsMutation.error ? (
                <Alert variant="destructive" title="Bulk deletion failed">
                  {normalizeApiError(deleteVideoMcqsMutation.error).message}
                </Alert>
              ) : null}
              <Alert variant="warning" title="Irreversible bulk deletion">
                This permanently deletes all <strong>{mcqs.length}</strong> MCQ(s) for{' '}
                <strong>{video.title}</strong> and may revert the video to Draft status.
              </Alert>
            </div>
          </Dialog>
        </div>
      ) : null}
    </Dialog>
  );
}
