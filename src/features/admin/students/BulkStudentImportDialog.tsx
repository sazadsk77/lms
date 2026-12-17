import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { OnboardStudentPayload, StudentRecord } from '@/api/contracts/students';
import { studentService } from '@/api/services/studentService';
import { useAuth } from '@/app/providers/AuthContext';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/DataDisplay';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, Skeleton, useToast } from '@/components/ui/Feedback';
import {
  ASSIGN_TEMPLATE_HEADERS,
  REGISTER_TEMPLATE_HEADERS,
  buildSafeCsv,
  deriveSampleAdmissionId,
  normalizeHeaderKey,
  summarizeBulkRows,
  validateBulkRows,
  type BulkImportMode,
  type BulkImportRawRow,
  type BulkImportValidatedRow,
} from '@/features/admin/students/bulkImportUtils';
import {
  downloadBulkTemplate,
  parseBulkSpreadsheetFile,
  triggerFileDownload,
} from '@/features/admin/students/bulkSpreadsheet';
import { cn } from '@/utils/cn';

interface BulkStudentImportDialogProps {
  open: boolean;
  schoolId: number | null;
  onClose: () => void;
}

type ImportStep = 1 | 2 | 3 | 4 | 5;

interface RowExecutionOutcome {
  row: BulkImportValidatedRow;
  outcome: 'success' | 'failed' | 'skipped' | 'uncertain';
  message: string;
}

export function BulkStudentImportDialog({ open, schoolId, onClose }: BulkStudentImportDialogProps) {
  const queryClient = useQueryClient();
  const { role } = useAuth();
  const { addToast } = useToast();

  const [step, setStep] = useState<ImportStep>(1);
  const [mode, setMode] = useState<BulkImportMode>('assign');
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [detectedHeaders, setDetectedHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<BulkImportRawRow[]>([]);
  const [validatedRows, setValidatedRows] = useState<BulkImportValidatedRow[]>([]);
  const [loadingReference, setLoadingReference] = useState(false);
  const [referenceError, setReferenceError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [totalToProcess, setTotalToProcess] = useState(0);
  const [outcomes, setOutcomes] = useState<RowExecutionOutcome[]>([]);
  const [executionStoppedReason, setExecutionStoppedReason] = useState<string | null>(null);
  const [isReconciling, setIsReconciling] = useState(false);
  const [templateMeta, setTemplateMeta] = useState<{
    nextAdmId: string | null;
    existingStudents: StudentRecord[];
  }>({ nextAdmId: null, existingStudents: [] });

  const cancelRequestedRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open || schoolId === null || role !== 'admin') return;
    let active = true;
    void Promise.allSettled([
      studentService.getStudentManageData({ schoolId }),
      studentService.getOnboardingMetadata({ schoolId }),
    ]).then(([manageRes, metaRes]) => {
      if (!active) return;
      setTemplateMeta({
        nextAdmId: metaRes.status === 'fulfilled' ? metaRes.value.nextAdmId : null,
        existingStudents: manageRes.status === 'fulfilled' ? manageRes.value.students : [],
      });
    });
    return () => {
      active = false;
    };
  }, [open, role, schoolId]);

  const resetWorkflow = () => {
    cancelRequestedRef.current = false;
    setStep(1);
    setMode('assign');
    setFileName(null);
    setFileError(null);
    setDetectedHeaders([]);
    setRawRows([]);
    setValidatedRows([]);
    setLoadingReference(false);
    setReferenceError(null);
    setConfirmed(false);
    setIsRunning(false);
    setProcessedCount(0);
    setTotalToProcess(0);
    setOutcomes([]);
    setExecutionStoppedReason(null);
    setIsReconciling(false);
  };

  useEffect(() => {
    if (!open) {
      resetWorkflow();
    }
  }, [open]);

  const handleSafeClose = () => {
    if (isRunning) return;
    resetWorkflow();
    onClose();
  };

  const summary = useMemo(() => summarizeBulkRows(validatedRows), [validatedRows]);

  const missingColumns = useMemo(() => {
    const normalized = new Set(detectedHeaders.map(normalizeHeaderKey));
    const required =
      mode === 'assign'
        ? ['admission id', 'class', 'section']
        : ['student name', 'class', 'section', 'password'];
    return required.filter((col) => {
      if (col === 'student name') {
        return (
          !normalized.has('student name') && !normalized.has('name') && !normalized.has('full name')
        );
      }
      if (col === 'admission id') {
        return (
          !normalized.has('admission id') && !normalized.has('adm id') && !normalized.has('admid')
        );
      }
      return !normalized.has(col);
    });
  }, [detectedHeaders, mode]);

  const loadReferenceAndValidate = async (
    rowsToValidate: readonly BulkImportRawRow[],
    targetMode: BulkImportMode,
  ) => {
    if (schoolId === null || role !== 'admin') {
      setReferenceError('School Admin authorization and school context are required.');
      return;
    }

    setLoadingReference(true);
    setReferenceError(null);
    try {
      const [manageData, metaData] = await Promise.all([
        studentService.getStudentManageData({ schoolId }),
        studentService.getOnboardingMetadata({ schoolId }),
      ]);

      const classes = manageData.classes.length > 0 ? manageData.classes : metaData.classes;
      const sections = manageData.sections.length > 0 ? manageData.sections : metaData.sections;

      let allStudents = manageData.students;
      let directoryIncomplete =
        manageData.totalStudents === null || manageData.students.length < manageData.totalStudents;

      if (directoryIncomplete && classes.length > 0) {
        const byId = new Map<number, StudentRecord>();
        for (const st of allStudents) byId.set(st.id, st);
        let anySliceIncomplete = false;
        const sliceResults = await Promise.all(
          classes.map((cls) => studentService.getStudentManageData({ schoolId, classId: cls.id })),
        );
        for (const slice of sliceResults) {
          for (const st of slice.students) byId.set(st.id, st);
          if (slice.totalStudents === null || slice.students.length < slice.totalStudents) {
            anySliceIncomplete = true;
          }
        }
        allStudents = Array.from(byId.values());
        directoryIncomplete = anySliceIncomplete;
      }

      if (directoryIncomplete && targetMode === 'assign') {
        setReferenceError(
          'Student directory appears paginated or incomplete; Mode A cannot safely verify all student identities.',
        );
        return;
      }

      setTemplateMeta({ nextAdmId: metaData.nextAdmId, existingStudents: allStudents });

      const validated = validateBulkRows({
        mode: targetMode,
        rawRows: rowsToValidate,
        existingStudents: allStudents,
        classes,
        sections,
        authorizedParents: metaData.parents,
      });

      setValidatedRows(validated);
      setStep(3);
    } catch (err) {
      setReferenceError(normalizeApiError(err).message);
    } finally {
      setLoadingReference(false);
    }
  };

  const handleFileSelected = async (file: File | null) => {
    if (!file) return;
    setFileError(null);
    setReferenceError(null);
    setConfirmed(false);

    try {
      const parsed = await parseBulkSpreadsheetFile(file);
      setFileName(file.name);
      setDetectedHeaders(parsed.headers);
      setRawRows(parsed.rawRows);
      await loadReferenceAndValidate(parsed.rawRows, mode);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Unable to parse spreadsheet file.');
    }
  };

  const toggleExcludeRow = (rowNumber: number) => {
    setValidatedRows((prev) =>
      prev.map((r) => (r.rowNumber === rowNumber ? { ...r, excluded: !r.excluded } : r)),
    );
  };

  const excludeAllInvalid = () => {
    setValidatedRows((prev) =>
      prev.map((r) =>
        r.status === 'invalid' || r.status === 'duplicate' ? { ...r, excluded: true } : r,
      ),
    );
  };

  const executeRows = async (rowsToRun: readonly BulkImportValidatedRow[]) => {
    if (schoolId === null || role !== 'admin' || isRunning) return;

    const activeRows = rowsToRun.filter((r) => !r.excluded);
    const validRows = activeRows.filter((r) => r.status === 'valid');
    const skippedRows = activeRows.filter((r) => r.status !== 'valid');

    setStep(5);
    setIsRunning(true);
    cancelRequestedRef.current = false;
    setExecutionStoppedReason(null);
    setTotalToProcess(validRows.length);
    setProcessedCount(0);

    const initialSkipped: RowExecutionOutcome[] = skippedRows.map((row) => ({
      row,
      outcome: 'skipped',
      message: row.error ?? 'Skipped during validation.',
    }));
    const collected: RowExecutionOutcome[] = [...initialSkipped];
    setOutcomes(collected);

    let anySuccess = false;

    for (let i = 0; i < validRows.length; i += 1) {
      if (cancelRequestedRef.current) {
        for (let j = i; j < validRows.length; j += 1) {
          collected.push({
            row: validRows[j]!,
            outcome: 'skipped',
            message: 'Canceled before execution.',
          });
        }
        setExecutionStoppedReason(
          'Import canceled. Already completed backend records were not rolled back.',
        );
        break;
      }

      const row = validRows[i]!;
      try {
        if (row.mode === 'assign') {
          if (!row.resolvedStudentId || !row.resolvedClassId || !row.resolvedSectionId) {
            throw new Error('Missing resolved student, class, or section ID.');
          }
          await studentService.reassignStudent({
            student_id: row.resolvedStudentId,
            school_id: schoolId,
            class_id: row.resolvedClassId,
            section_id: row.resolvedSectionId,
          });
          collected.push({
            row,
            outcome: 'success',
            message: `Assigned to ${row.targetClassName} — ${row.targetSectionName}.`,
          });
          anySuccess = true;
        } else {
          if (!row.resolvedClassId || !row.resolvedSectionId) {
            throw new Error('Missing resolved class or section ID.');
          }
          const payload: OnboardStudentPayload = {
            school_id: schoolId,
            name: row.studentName,
            class_id: row.resolvedClassId,
            section_id: row.resolvedSectionId,
            ...(row.admId ? { adm_id: row.admId } : {}),
            ...(row.admNumber ? { adm_number: row.admNumber } : {}),
            ...(row.password ? { password: row.password } : {}),
            ...(row.existingParentId ? { existing_parent_id: row.existingParentId } : {}),
            ...(row.parentName ? { parent_name: row.parentName } : {}),
            ...(row.parentMobile ? { parent_mobile: row.parentMobile } : {}),
            ...(row.parentAddress ? { parent_address: row.parentAddress } : {}),
            ...(row.parentPassword ? { parent_password: row.parentPassword } : {}),
          };
          await studentService.onboardStudent(payload);
          collected.push({
            row,
            outcome: 'success',
            message: `Registered into ${row.targetClassName} — ${row.targetSectionName}.`,
          });
          anySuccess = true;
        }
      } catch (err) {
        const apiErr = normalizeApiError(err);
        if (apiErr.status === 401) {
          collected.push({
            row,
            outcome: 'failed',
            message: 'Session expired (401). Please sign in again.',
          });
          for (let j = i + 1; j < validRows.length; j += 1) {
            collected.push({
              row: validRows[j]!,
              outcome: 'skipped',
              message: 'Stopped due to session expiration.',
            });
          }
          setExecutionStoppedReason('Session expired (401). Import paused safely.');
          setOutcomes([...collected]);
          setProcessedCount(i + 1);
          break;
        }

        const isUncertain =
          apiErr.code === 'NETWORK_ERROR' ||
          apiErr.code === 'TIMEOUT' ||
          (apiErr.status !== null && apiErr.status >= 500);

        collected.push({
          row,
          outcome: isUncertain ? 'uncertain' : 'failed',
          message: apiErr.message,
        });
      }

      setOutcomes([...collected]);
      setProcessedCount(i + 1);
    }

    setIsRunning(false);
    if (anySuccess) {
      await queryClient.invalidateQueries({ queryKey: ['lms-v3'] });
      addToast({
        title: 'Bulk import finished',
        description: `${collected.filter((o) => o.outcome === 'success').length} record(s) processed successfully.`,
        variant: 'success',
      });
    }
  };

  const reconcileUncertainRows = async () => {
    if (schoolId === null || isReconciling) return;
    setIsReconciling(true);
    try {
      const latest = await studentService.getStudentManageData({ schoolId });
      const byAdm = new Map<string, StudentRecord>();
      for (const s of latest.students) {
        const adm = (s.admId ?? s.admNumber ?? '').trim().toLowerCase();
        if (adm) byAdm.set(adm, s);
      }

      setOutcomes((prev) =>
        prev.map((item) => {
          if (item.outcome !== 'uncertain') return item;
          const admKey = item.row.admId.trim().toLowerCase();
          const match = admKey ? byAdm.get(admKey) : undefined;
          if (
            item.row.mode === 'assign' &&
            match &&
            match.classId === item.row.resolvedClassId &&
            match.sectionId === item.row.resolvedSectionId
          ) {
            return {
              ...item,
              outcome: 'success',
              message: 'Reconciled: class and section already updated on server.',
            };
          }
          if (item.row.mode === 'register' && match) {
            return {
              ...item,
              outcome: 'success',
              message: 'Reconciled: student record exists on server.',
            };
          }
          return {
            ...item,
            outcome: 'failed',
            message: 'Reconciled: record was not applied on server and can be retried.',
          };
        }),
      );
    } catch (err) {
      addToast({
        title: 'Reconciliation failed',
        description: normalizeApiError(err).message,
        variant: 'destructive',
      });
    } finally {
      setIsReconciling(false);
    }
  };

  const handleDownloadErrorReport = () => {
    const failedItems = outcomes.filter((o) => o.outcome === 'failed' || o.outcome === 'uncertain');
    const headers = [
      'Row #',
      'Admission ID',
      'Student Name',
      'Class',
      'Section',
      'Status',
      'Error',
    ];
    const rows = failedItems.map((item) => [
      item.row.rowNumber,
      item.row.admId,
      item.row.studentName,
      item.row.targetClassName,
      item.row.targetSectionName,
      item.outcome,
      item.message,
    ]);
    const csv = buildSafeCsv(headers, rows);
    triggerFileDownload(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      `lms-bulk-import-errors-${mode}.csv`,
    );
  };

  const handleRetryFailed = async () => {
    const failedRows = outcomes
      .filter((o) => o.outcome === 'failed')
      .map((o) => ({ ...o.row, excluded: false }));
    if (failedRows.length === 0) return;
    await executeRows(failedRows);
  };

  const successCount = outcomes.filter((o) => o.outcome === 'success').length;
  const failedCount = outcomes.filter((o) => o.outcome === 'failed').length;
  const skippedCount = outcomes.filter((o) => o.outcome === 'skipped').length;
  const uncertainCount = outcomes.filter((o) => o.outcome === 'uncertain').length;

  return (
    <Dialog
      open={open}
      onClose={handleSafeClose}
      title="Bulk Student Import"
      description="Import students or update existing class-section assignments using CSV or Excel."
      className="max-w-4xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-muted-foreground">Step {step} of 5</div>
          <div className="flex flex-wrap gap-2">
            {step > 1 && step < 5 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((prev) => (prev - 1) as ImportStep)}
                disabled={loadingReference || isRunning}
              >
                Back
              </Button>
            ) : null}
            {step === 1 ? (
              <Button type="button" onClick={() => setStep(2)}>
                Continue
              </Button>
            ) : null}
            {step === 3 ? (
              <Button
                type="button"
                disabled={missingColumns.length > 0 || loadingReference}
                onClick={() => setStep(4)}
              >
                Preview Records
              </Button>
            ) : null}
            {step === 4 ? (
              <Button
                type="button"
                disabled={summary.valid === 0 || !confirmed || isRunning}
                onClick={() => void executeRows(validatedRows)}
              >
                Confirm &amp; Start Import ({summary.valid})
              </Button>
            ) : null}
            {step === 5 && isRunning ? (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  cancelRequestedRef.current = true;
                }}
              >
                Cancel Remaining
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={handleSafeClose} disabled={isRunning}>
              {step === 5 && !isRunning ? 'Close' : 'Cancel'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3 text-xs">
          {[
            { num: 1, label: '1. Mode' },
            { num: 2, label: '2. File' },
            { num: 3, label: '3. Columns' },
            { num: 4, label: '4. Preview' },
            { num: 5, label: '5. Import' },
          ].map((s) => (
            <span
              key={s.num}
              className={cn(
                'rounded-md px-2.5 py-1 font-medium',
                step === s.num
                  ? 'bg-primary text-primary-foreground'
                  : step > s.num
                    ? 'bg-success-bg text-success-text'
                    : 'bg-surface-muted text-muted-foreground',
              )}
            >
              {s.label}
            </span>
          ))}
        </div>

        {step === 1 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setMode('assign')}
              className={cn(
                'cursor-pointer rounded-lg border p-4 text-left transition-colors',
                mode === 'assign'
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-border bg-surface hover:bg-surface-muted',
              )}
            >
              <div className="font-semibold text-foreground">Mode A: Assign Existing Students</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Updates class and section for already registered students using Admission ID via PUT
                /student_manage.php. Does not create accounts or reset passwords.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setMode('register')}
              className={cn(
                'cursor-pointer rounded-lg border p-4 text-left transition-colors',
                mode === 'register'
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-border bg-surface hover:bg-surface-muted',
              )}
            >
              <div className="font-semibold text-foreground">Mode B: Register New Students</div>
              <p className="mt-1 text-xs text-muted-foreground">
                Creates new student accounts (and optional parent links) via POST
                /onboard_student.php. Duplicates are rejected without overwriting.
              </p>
            </button>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-surface-muted p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-medium text-foreground">
                  Download{' '}
                  {mode === 'assign' ? 'Existing Student Assignment' : 'New Student Registration'}{' '}
                  Template
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadBulkTemplate(mode, 'xlsx', {
                        sampleAdmId: deriveSampleAdmissionId({
                          mode,
                          nextAdmId: templateMeta.nextAdmId,
                          existingStudents: templateMeta.existingStudents,
                        }),
                      })
                    }
                    leftIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Excel (.xlsx)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadBulkTemplate(mode, 'csv', {
                        sampleAdmId: deriveSampleAdmissionId({
                          mode,
                          nextAdmId: templateMeta.nextAdmId,
                          existingStudents: templateMeta.existingStudents,
                        }),
                      })
                    }
                    leftIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    CSV (.csv)
                  </Button>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Columns:{' '}
                {(mode === 'assign' ? ASSIGN_TEMPLATE_HEADERS : REGISTER_TEMPLATE_HEADERS).join(
                  ', ',
                )}
                . Maximum 500 rows per import (2 MB max).
              </p>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFileSelected(e.dataTransfer.files?.[0] ?? null);
              }}
              className={cn(
                'flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors',
                isDragging ? 'border-primary bg-primary/5' : 'border-border bg-surface',
              )}
            >
              <Upload className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
              <div className="text-sm font-medium text-foreground">
                Drag and drop your .csv or .xlsx file here
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx"
                aria-label="Select spreadsheet file"
                className="sr-only"
                onChange={(e) => void handleFileSelected(e.target.files?.[0] ?? null)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={loadingReference}
              >
                Browse File
              </Button>
              {fileName ? (
                <div className="text-xs text-muted-foreground">Selected: {fileName}</div>
              ) : null}
            </div>

            {loadingReference ? <Skeleton className="h-14 w-full" /> : null}
            {fileError ? (
              <Alert variant="destructive" title="Invalid File">
                {fileError}
              </Alert>
            ) : null}
            {referenceError ? (
              <Alert variant="destructive" title="Unable to Load School Data">
                {referenceError}
              </Alert>
            ) : null}
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-surface p-4 text-sm">
              <div className="font-semibold text-foreground">Detected Columns ({fileName})</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {detectedHeaders.map((h) => (
                  <Badge key={h} variant="secondary">
                    {h}
                  </Badge>
                ))}
              </div>
            </div>

            {missingColumns.length > 0 ? (
              <Alert variant="destructive" title="Missing Required Columns">
                Required columns missing: {missingColumns.join(', ')}. Please download the template
                and re-upload.
              </Alert>
            ) : (
              <Alert variant="success" title="Columns Verified">
                All required columns are present. {rawRows.length} data row(s) parsed safely in
                memory.
              </Alert>
            )}
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-5">
              <div className="rounded-md border border-border bg-surface-muted p-2.5 text-center">
                <div className="text-xs text-muted-foreground">Total</div>
                <div className="text-lg font-bold text-foreground">{summary.total}</div>
              </div>
              <div className="rounded-md border border-border bg-success-bg p-2.5 text-center">
                <div className="text-xs text-success-text">Valid</div>
                <div className="text-lg font-bold text-success-text">{summary.valid}</div>
              </div>
              <div className="rounded-md border border-border bg-destructive-bg p-2.5 text-center">
                <div className="text-xs text-destructive">Invalid</div>
                <div className="text-lg font-bold text-destructive">{summary.invalid}</div>
              </div>
              <div className="rounded-md border border-border bg-warning-bg p-2.5 text-center">
                <div className="text-xs text-warning-text">Duplicates</div>
                <div className="text-lg font-bold text-warning-text">{summary.duplicate}</div>
              </div>
              <div className="rounded-md border border-border bg-surface-muted p-2.5 text-center">
                <div className="text-xs text-muted-foreground">No Change</div>
                <div className="text-lg font-bold text-foreground">{summary.noChange}</div>
              </div>
            </div>

            {summary.invalid + summary.duplicate > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-muted px-3 py-2 text-xs">
                <span className="text-foreground-secondary">
                  Invalid or duplicate rows will be skipped automatically, or you can exclude them.
                </span>
                <Button type="button" size="sm" variant="outline" onClick={excludeAllInvalid}>
                  Exclude Invalid Rows
                </Button>
              </div>
            ) : null}

            <div className="max-h-64 overflow-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-surface-muted text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Admission ID</th>
                    <th className="px-3 py-2">Student</th>
                    {mode === 'assign' ? <th className="px-3 py-2">Current</th> : null}
                    <th className="px-3 py-2">Target Class</th>
                    <th className="px-3 py-2">Target Section</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Details</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-surface">
                  {validatedRows.map((row) => (
                    <tr key={row.rowNumber} className={row.excluded ? 'opacity-45' : ''}>
                      <td className="px-3 py-2 font-medium">{row.rowNumber}</td>
                      <td className="px-3 py-2">{row.admId || 'Auto'}</td>
                      <td className="px-3 py-2">{row.studentName || '—'}</td>
                      {mode === 'assign' ? (
                        <td className="px-3 py-2">
                          {row.currentClassName ?? '—'} / {row.currentSectionName ?? '—'}
                        </td>
                      ) : null}
                      <td className="px-3 py-2">{row.targetClassName || '—'}</td>
                      <td className="px-3 py-2">{row.targetSectionName || '—'}</td>
                      <td className="px-3 py-2">
                        <Badge
                          variant={
                            row.status === 'valid'
                              ? 'success'
                              : row.status === 'no_change'
                                ? 'outline'
                                : row.status === 'duplicate'
                                  ? 'warning'
                                  : 'destructive'
                          }
                        >
                          {row.status}
                        </Badge>
                      </td>
                      <td className="max-w-[200px] truncate px-3 py-2 text-muted-foreground">
                        {row.error ?? 'Ready'}
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => toggleExcludeRow(row.rowNumber)}
                          className="cursor-pointer text-primary hover:underline"
                        >
                          {row.excluded ? 'Include' : 'Exclude'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 text-xs">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border text-primary"
              />
              <span className="text-foreground-secondary">
                I confirm importing <strong>{summary.valid}</strong> valid record(s) in{' '}
                <strong>
                  {mode === 'assign' ? 'Assign Existing Students' : 'Register New Students'}
                </strong>{' '}
                mode for school #{schoolId}. Rows are processed sequentially and cannot be rolled
                back automatically if canceled mid-import.
              </span>
            </label>
          </div>
        ) : null}

        {step === 5 ? (
          <div className="space-y-4">
            <div className="space-y-2 rounded-lg border border-border bg-surface-muted p-4">
              <div className="flex items-center justify-between text-sm font-medium text-foreground">
                <span>
                  {isRunning
                    ? `Processing ${processedCount} of ${totalToProcess}`
                    : 'Import Summary'}
                </span>
                <span>
                  {totalToProcess > 0 ? Math.round((processedCount / totalToProcess) * 100) : 100}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={processedCount}
                aria-valuemin={0}
                aria-valuemax={Math.max(1, totalToProcess)}
                className="h-2 w-full overflow-hidden rounded-full bg-border"
              >
                <div
                  className="h-full bg-primary transition-all duration-200"
                  style={{
                    width: `${totalToProcess > 0 ? Math.round((processedCount / totalToProcess) * 100) : 100}%`,
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-4 pt-1 text-xs">
                <span className="inline-flex items-center gap-1 text-success-text">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Successful: {successCount}
                </span>
                <span className="inline-flex items-center gap-1 text-destructive">
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Failed: {failedCount}
                </span>
                <span className="text-muted-foreground">Skipped: {skippedCount}</span>
                {uncertainCount > 0 ? (
                  <span className="inline-flex items-center gap-1 text-warning-text">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Uncertain: {uncertainCount}
                  </span>
                ) : null}
              </div>
            </div>

            {executionStoppedReason ? (
              <Alert variant="warning" title="Import Notice">
                {executionStoppedReason}
              </Alert>
            ) : null}

            {!isRunning && (failedCount > 0 || uncertainCount > 0) ? (
              <div className="flex flex-wrap gap-2">
                {uncertainCount > 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    isLoading={isReconciling}
                    onClick={() => void reconcileUncertainRows()}
                  >
                    Reconcile Uncertain Rows
                  </Button>
                ) : null}
                {failedCount > 0 ? (
                  <Button type="button" size="sm" onClick={() => void handleRetryFailed()}>
                    Retry Failed Rows ({failedCount})
                  </Button>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadErrorReport}
                  leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Download Error Report (.csv)
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
