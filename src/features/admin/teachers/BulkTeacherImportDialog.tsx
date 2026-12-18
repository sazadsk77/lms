import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { OnboardTeacherPayload, SubjectOption, TeacherRecord } from '@/api/contracts/teachers';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/DataDisplay';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { buildSafeCsv, type BulkImportRawRow } from '@/features/admin/students/bulkImportUtils';
import {
  buildXlsxWorkbookBlob,
  parseBulkSpreadsheetFile,
  triggerFileDownload,
} from '@/features/admin/students/bulkSpreadsheet';
import { useTeacherMutations } from '@/features/admin/teachers/useTeacherQueries';

export interface BulkTeacherImportDialogProps {
  open: boolean;
  schoolId: number | null;
  existingTeachers: readonly TeacherRecord[];
  subjects: readonly SubjectOption[];
  onClose: () => void;
}

interface ParsedTeacherRow {
  rowNumber: number;
  name: string;
  mobileNo: string;
  qualification: string;
  subjectId: number | null;
  subjectLabel: string;
  sctId: string;
  sctNumber: string;
  password: string;
  errors: string[];
}

interface TeacherImportResultRow {
  rowNumber: number;
  name: string;
  status: 'imported' | 'failed';
  message: string;
}

const TEACHER_TEMPLATE_HEADERS = [
  'name',
  'mobile_no',
  'qualification',
  'subject_id',
  'sct_id',
  'sct_number',
  'password',
] as const;

function normalizeHeader(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

export function BulkTeacherImportDialog({
  open,
  schoolId,
  existingTeachers,
  subjects,
  onClose,
}: BulkTeacherImportDialogProps) {
  const { addToast } = useToast();
  const { onboardTeacherMutation } = useTeacherMutations();

  const [fileError, setFileError] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedTeacherRow[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [results, setResults] = useState<TeacherImportResultRow[] | null>(null);

  const existingMobiles = useMemo(
    () =>
      new Set(existingTeachers.map((t) => (t.mobileNo ?? '').trim()).filter((m) => m.length > 0)),
    [existingTeachers],
  );

  const existingSctIds = useMemo(
    () =>
      new Set(
        existingTeachers
          .map((t) => (t.sctId ?? '').trim().toLowerCase())
          .filter((s) => s.length > 0),
      ),
    [existingTeachers],
  );

  const resetState = () => {
    setFileError(null);
    setParsedRows([]);
    setResults(null);
    setIsImporting(false);
  };

  const handleClose = () => {
    if (isImporting) return;
    resetState();
    onClose();
  };

  const handleDownloadTemplate = (format: 'csv' | 'xlsx') => {
    const sampleSubjectId = subjects[0]?.id ? String(subjects[0].id) : '1';
    const sampleDataRows = [
      ['Kavita Rao', '9876543210', 'M.Sc., B.Ed.', sampleSubjectId, '', '', ''],
    ];
    if (format === 'csv') {
      const csv = buildSafeCsv(TEACHER_TEMPLATE_HEADERS, sampleDataRows);
      triggerFileDownload(
        new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
        'teacher-bulk-import-template.csv',
      );
      return;
    }
    const blob = buildXlsxWorkbookBlob([
      { name: 'Teachers', rows: [TEACHER_TEMPLATE_HEADERS, ...sampleDataRows] },
    ]);
    triggerFileDownload(blob, 'teacher-bulk-import-template.xlsx');
  };

  const processParsedRows = (rawRows: BulkImportRawRow[]) => {
    if (rawRows.length === 0) {
      setFileError('No non-empty teacher rows were found.');
      return;
    }

    const seenMobiles = new Set<string>();
    const seenSctIds = new Set<string>();

    const validated: ParsedTeacherRow[] = rawRows.map((raw) => {
      const normalizedCells: Record<string, string> = {};
      for (const [k, v] of Object.entries(raw.cells)) {
        normalizedCells[normalizeHeader(k)] = v.trim();
      }
      const pick = (aliases: readonly string[]) => {
        for (const a of aliases) {
          if (normalizedCells[a]) return normalizedCells[a]!;
        }
        return '';
      };

      const name = pick(['name', 'teacher_name', 'full_name']);
      const mobileNo = pick(['mobile_no', 'mobile', 'phone']);
      const qualification = pick(['qualification']);
      const rawSubjectId = pick(['subject_id']);
      const rawSubjectName = pick(['subject_name', 'subject']);
      const sctId = pick(['sct_id', 'staff_code']);
      const sctNumber = pick(['sct_number', 'staff_no']);
      const password = pick(['password']);

      const errors: string[] = [];
      if (!name) errors.push('Teacher name is required.');
      if (!mobileNo || !/^\d{10,15}$/.test(mobileNo)) {
        errors.push('Valid mobile number (10–15 digits) is required.');
      } else {
        if (existingMobiles.has(mobileNo)) errors.push('Mobile number already registered.');
        if (seenMobiles.has(mobileNo)) errors.push('Duplicate mobile number in file.');
        seenMobiles.add(mobileNo);
      }

      if (!qualification) errors.push('Qualification is required.');

      let subjectId: number | null = null;
      let subjectLabel = '';
      if (rawSubjectId && /^\d+$/.test(rawSubjectId) && Number(rawSubjectId) > 0) {
        const parsedId = Number(rawSubjectId);
        const match = subjects.find((s) => s.id === parsedId);
        if (subjects.length === 0 || match) {
          subjectId = parsedId;
          subjectLabel = match ? match.name : `Subject #${parsedId}`;
        } else {
          errors.push(`Unknown subject_id "${rawSubjectId}".`);
        }
      } else if (rawSubjectName) {
        const match = subjects.find((s) => s.name.toLowerCase() === rawSubjectName.toLowerCase());
        if (match) {
          subjectId = match.id;
          subjectLabel = match.name;
        } else {
          errors.push(`Unknown subject "${rawSubjectName}".`);
        }
      } else {
        errors.push('subject_id is required by the backend.');
      }

      if (sctId) {
        const key = sctId.toLowerCase();
        if (existingSctIds.has(key)) errors.push('Staff Code already exists.');
        if (seenSctIds.has(key)) errors.push('Duplicate Staff Code in file.');
        seenSctIds.add(key);
      }

      return {
        rowNumber: raw.rowNumber,
        name,
        mobileNo,
        qualification,
        subjectId,
        subjectLabel,
        sctId,
        sctNumber,
        password,
        errors,
      };
    });

    setParsedRows(validated);
  };

  const handleFileChange = async (file: File | null) => {
    setFileError(null);
    setParsedRows([]);
    setResults(null);
    if (!file) return;

    try {
      const { rawRows } = await parseBulkSpreadsheetFile(file);
      processParsedRows(rawRows);
    } catch (err) {
      setFileError(
        err instanceof Error
          ? err.message
          : 'Unable to read spreadsheet file. Please check the format and try again.',
      );
    }
  };

  const validRows = useMemo(
    () => parsedRows.filter((r) => r.errors.length === 0 && r.subjectId !== null),
    [parsedRows],
  );

  const handleImport = async () => {
    if (schoolId === null || validRows.length === 0 || isImporting) return;
    setIsImporting(true);
    const outcome: TeacherImportResultRow[] = [];

    for (const row of validRows) {
      const payload: OnboardTeacherPayload = {
        school_id: schoolId,
        name: row.name,
        mobile_no: row.mobileNo,
        qualification: row.qualification,
        subject_id: row.subjectId!,
      };
      if (row.sctId) payload.sct_id = row.sctId;
      if (row.sctNumber) payload.sct_number = row.sctNumber;
      if (row.password) payload.password = row.password;

      try {
        await onboardTeacherMutation.mutateAsync(payload);
        outcome.push({
          rowNumber: row.rowNumber,
          name: row.name,
          status: 'imported',
          message: 'Registered successfully',
        });
      } catch (err) {
        outcome.push({
          rowNumber: row.rowNumber,
          name: row.name,
          status: 'failed',
          message: normalizeApiError(err).message,
        });
      }
    }

    setResults(outcome);
    setIsImporting(false);
    const okCount = outcome.filter((r) => r.status === 'imported').length;
    addToast({
      title: 'Bulk teacher import completed',
      description: `${okCount} of ${outcome.length} teacher(s) registered.`,
      variant: okCount > 0 ? 'success' : 'warning',
    });
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Bulk Teacher Registration"
      description="Upload a CSV or Excel (.xlsx) file to register multiple teachers using POST /onboard_teacher.php."
      className="max-w-3xl"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleClose} disabled={isImporting}>
            Close
          </Button>
          {results === null ? (
            <Button
              type="button"
              onClick={() => void handleImport()}
              disabled={validRows.length === 0 || isImporting || schoolId === null}
              isLoading={isImporting}
              leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
            >
              Register {validRows.length} Valid Teacher{validRows.length === 1 ? '' : 's'}
            </Button>
          ) : null}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-muted p-3">
          <FileSpreadsheet className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="text-xs font-medium text-foreground">Download Template:</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleDownloadTemplate('csv')}
            leftIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            CSV Template
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleDownloadTemplate('xlsx')}
            leftIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Excel (.xlsx) Template
          </Button>
        </div>

        <div>
          <label
            htmlFor="bulk-teacher-file"
            className="mb-1.5 block text-xs font-medium text-foreground"
          >
            Select Teacher Spreadsheet (.csv or .xlsx)
          </label>
          <input
            id="bulk-teacher-file"
            type="file"
            accept=".csv,.xlsx"
            disabled={isImporting}
            onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-surface-muted file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground"
          />
        </div>

        {fileError ? (
          <Alert variant="destructive" title="Invalid spreadsheet">
            {fileError}
          </Alert>
        ) : null}

        {parsedRows.length > 0 && results === null ? (
          <div className="max-h-64 overflow-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-muted text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">Mobile</th>
                  <th className="px-3 py-2">Subject</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {parsedRows.map((row) => (
                  <tr key={row.rowNumber}>
                    <td className="px-3 py-2">{row.rowNumber}</td>
                    <td className="px-3 py-2 font-medium text-foreground">{row.name || '—'}</td>
                    <td className="px-3 py-2">{row.mobileNo || '—'}</td>
                    <td className="px-3 py-2">{row.subjectLabel || '—'}</td>
                    <td className="px-3 py-2">
                      {row.errors.length === 0 ? (
                        <Badge variant="success">Ready</Badge>
                      ) : (
                        <span className="text-destructive">{row.errors.join(' ')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {results ? (
          <div className="max-h-64 overflow-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-surface-muted text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">Row</th>
                  <th className="px-3 py-2">Teacher</th>
                  <th className="px-3 py-2">Result</th>
                  <th className="px-3 py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {results.map((r) => (
                  <tr key={r.rowNumber}>
                    <td className="px-3 py-2">{r.rowNumber}</td>
                    <td className="px-3 py-2 font-medium text-foreground">{r.name}</td>
                    <td className="px-3 py-2">
                      <Badge variant={r.status === 'imported' ? 'success' : 'destructive'}>
                        {r.status === 'imported' ? 'Registered' : 'Failed'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}
