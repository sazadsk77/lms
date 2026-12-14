import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { McqOptionKey, McqQuestionRecord } from '@/api/contracts/mcqs';
import { MCQCard } from '@/components/learning/AssessmentAndTimetable';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/DataDisplay';
import { Alert, EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';

export function QuizLoadingState() {
  return (
    <div className="space-y-3" data-testid="quiz-loading">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

export function QuizEmptyState() {
  return (
    <EmptyState
      title="No quiz questions available"
      description="This video does not have any MCQ questions yet."
    />
  );
}

export function QuizErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <ErrorState message={message} {...(onRetry ? { onRetry } : {})} />;
}

export interface QuizRunnerProps {
  questions: readonly McqQuestionRecord[];
  isPreview?: boolean;
  poolReset?: boolean;
  onResetSelections?: () => void;
  onNewQuizDraw?: () => void;
  isDrawingNewQuiz?: boolean;
}

export function QuizRunner({
  questions,
  isPreview = false,
  poolReset = false,
  onResetSelections,
  onNewQuizDraw,
  isDrawingNewQuiz = false,
}: QuizRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, McqOptionKey>>({});
  const [finished, setFinished] = useState(false);

  if (questions.length === 0) {
    return <QuizEmptyState />;
  }

  const safeIndex = Math.min(currentIndex, questions.length - 1);
  const current = questions[safeIndex]!;

  const options: { label: McqOptionKey; text: string }[] = [
    { label: 'A', text: current.optionA },
    { label: 'B', text: current.optionB },
  ];
  if (current.optionC) options.push({ label: 'C', text: current.optionC });
  if (current.optionD) options.push({ label: 'D', text: current.optionD });

  const answeredCount = Object.keys(answers).length;

  const handleReset = () => {
    setAnswers({});
    setCurrentIndex(0);
    setFinished(false);
    onResetSelections?.();
  };

  const hasAllCorrectOptions = questions.every((q) => Boolean(q.correctOption));
  const correctCount = hasAllCorrectOptions
    ? questions.filter((q) => answers[q.id] === q.correctOption).length
    : null;

  return (
    <div className="space-y-4">
      {isPreview ? (
        <Alert variant="info" title="Administrative Local Preview">
          Previewing authorized question bank records locally. No student attempt or score is
          persisted.
        </Alert>
      ) : null}

      {poolReset ? (
        <Alert variant="info" title="Question pool wrapped">
          All available questions were seen in earlier draws; the question pool has wrapped around.
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            Question {safeIndex + 1} of {questions.length}
          </Badge>
          <span>{answeredCount} answered (temporary)</span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={handleReset}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Reset
        </Button>
      </div>

      <MCQCard
        index={safeIndex + 1}
        question={current.question}
        options={options}
        selectedOption={answers[current.id] ?? null}
        onSelectOption={(opt) => {
          if (!finished) {
            setAnswers((prev) => ({ ...prev, [current.id]: opt }));
          }
        }}
      />

      {finished ? (
        hasAllCorrectOptions && correctCount !== null ? (
          <Alert variant="success" title="Practice Feedback Only (Not Stored on Server)">
            Temporary local score: <strong>{correctCount}</strong> out of{' '}
            <strong>{questions.length}</strong> answered correctly.
            {answers[current.id] ? (
              <span className="mt-1 block text-xs">
                Question {safeIndex + 1}: Your answer ({answers[current.id]}) is{' '}
                {answers[current.id] === current.correctOption
                  ? 'correct.'
                  : `incorrect (correct option: ${current.correctOption}).`}
              </span>
            ) : (
              <span className="mt-1 block text-xs">
                Question {safeIndex + 1}: Not answered (correct option: {current.correctOption}).
              </span>
            )}
          </Alert>
        ) : (
          <Alert variant="info" title="Practice Session Completed">
            Automatic grading is unavailable through the current API because correct answers are not
            included in the quiz response. Results are not stored on the server.
          </Alert>
        )
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={safeIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            leftIcon={<ChevronLeft className="h-4 w-4" aria-hidden="true" />}
          >
            Previous
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={safeIndex >= questions.length - 1}
            onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
            rightIcon={<ChevronRight className="h-4 w-4" aria-hidden="true" />}
          >
            Next
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {!isPreview && !finished ? (
            <Button type="button" size="sm" variant="primary" onClick={() => setFinished(true)}>
              Finish Practice
            </Button>
          ) : null}
          {!isPreview && onNewQuizDraw ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              isLoading={isDrawingNewQuiz}
              onClick={() => {
                setAnswers({});
                setCurrentIndex(0);
                setFinished(false);
                onNewQuizDraw();
              }}
            >
              New Quiz
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
