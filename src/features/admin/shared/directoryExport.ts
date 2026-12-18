import { buildSafeCsv } from '@/features/admin/students/bulkImportUtils';
import {
  buildXlsxWorkbookBlob,
  triggerFileDownload,
} from '@/features/admin/students/bulkSpreadsheet';

export function exportDirectoryCsv(
  filename: string,
  headers: readonly string[],
  rows: readonly (readonly string[])[],
): void {
  const csv = buildSafeCsv(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  triggerFileDownload(blob, filename);
}

export function exportDirectoryXlsx(
  filename: string,
  sheetName: string,
  headers: readonly string[],
  rows: readonly (readonly string[])[],
): void {
  const blob = buildXlsxWorkbookBlob([{ name: sheetName, rows: [headers, ...rows] }]);
  triggerFileDownload(blob, filename);
}
