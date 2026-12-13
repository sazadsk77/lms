import type { ReactNode } from 'react';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/DataDisplay';
import { cn } from '@/utils/cn';

export interface QuizOptionProps {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
  selected?: boolean;
  isCorrect?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
}

export function QuizOption({
  label,
  text,
  selected = false,
  isCorrect,
  disabled = false,
  onSelect,
}: QuizOptionProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        'flex w-full cursor-pointer items-start gap-3 rounded-lg border p-3 text-left text-sm transition-colors disabled:cursor-not-allowed',
        selected
          ? 'border-primary bg-primary/5'
          : 'border-border bg-surface hover:bg-surface-muted',
        isCorrect === true && 'border-success bg-success-bg',
        isCorrect === false && 'border-destructive bg-destructive-bg',
      )}
    >
      <span
        className={cn(
          'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold',
          selected
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-border bg-surface-muted text-foreground',
        )}
      >
        {label}
      </span>
      <span className="text-foreground">{text}</span>
    </button>
  );
}

export interface MCQCardProps {
  index?: number;
  question: string;
  options: readonly { label: 'A' | 'B' | 'C' | 'D'; text: string }[];
  selectedOption?: 'A' | 'B' | 'C' | 'D' | null;
  correctOption?: 'A' | 'B' | 'C' | 'D';
  explanation?: string;
  onSelectOption?: (option: 'A' | 'B' | 'C' | 'D') => void;
  actions?: ReactNode;
}

export function MCQCard({
  index,
  question,
  options,
  selectedOption = null,
  correctOption,
  explanation,
  onSelectOption,
  actions,
}: MCQCardProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          {typeof index === 'number' ? <Badge variant="outline">Question {index}</Badge> : null}
          <CardTitle>{question}</CardTitle>
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </CardHeader>
      <CardContent className="space-y-2">
        {options.map((opt) => (
          <QuizOption
            key={opt.label}
            label={opt.label}
            text={opt.text}
            selected={selectedOption === opt.label}
            {...(correctOption ? { isCorrect: correctOption === opt.label } : {})}
            {...(onSelectOption ? { onSelect: () => onSelectOption(opt.label) } : {})}
          />
        ))}
        {explanation ? (
          <div className="mt-3 rounded-md border border-border bg-surface-muted p-3 text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">Explanation: </span>
            {explanation}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export interface TimetableCellProps {
  subject?: string;
  teacher?: string;
  classLabel?: string;
  onClick?: () => void;
}

export function TimetableCell({ subject, teacher, classLabel, onClick }: TimetableCellProps) {
  if (!subject) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex min-h-[64px] w-full cursor-pointer items-center justify-center rounded border border-dashed border-border p-2 text-xs text-muted-foreground hover:bg-surface-muted"
      >
        Unassigned
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[64px] w-full cursor-pointer flex-col justify-center rounded border border-border bg-primary/5 p-2 text-left transition-colors hover:bg-primary/10"
    >
      <div className="truncate text-xs font-semibold text-foreground">{subject}</div>
      {teacher ? <div className="truncate text-[11px] text-muted-foreground">{teacher}</div> : null}
      {classLabel ? (
        <div className="truncate text-[11px] text-muted-foreground">{classLabel}</div>
      ) : null}
    </button>
  );
}

export interface TimetableGridProps {
  days: readonly string[];
  periods: readonly number[];
  renderCell: (day: string, period: number) => ReactNode;
}

export function TimetableGrid({ days, periods, renderCell }: TimetableGridProps) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-border bg-surface shadow-xs">
      <table className="w-full min-w-[640px] border-collapse text-left text-xs">
        <thead className="border-b border-border bg-surface-muted text-muted-foreground">
          <tr>
            <th className="px-3 py-2.5 font-semibold">Period</th>
            {days.map((day) => (
              <th key={day} className="px-3 py-2.5 font-semibold">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {periods.map((period) => (
            <tr key={period}>
              <td className="px-3 py-2 font-semibold text-foreground whitespace-nowrap">
                Period {period}
              </td>
              {days.map((day) => (
                <td key={`${day}-${period}`} className="p-1.5 align-top">
                  {renderCell(day, period)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
