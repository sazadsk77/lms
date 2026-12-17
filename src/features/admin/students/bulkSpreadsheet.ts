import { strToU8, zipSync } from 'fflate';
import { readSheet } from 'read-excel-file/browser';
import {
  ASSIGN_TEMPLATE_HEADERS,
  MAX_BULK_ROWS,
  REGISTER_TEMPLATE_HEADERS,
  buildSafeCsv,
  parseCsvText,
  validateUploadFile,
  type BulkImportMode,
  type BulkImportRawRow,
} from '@/features/admin/students/bulkImportUtils';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colRef(colIdx: number, rowIdx: number): string {
  let n = colIdx + 1;
  let letters = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return `${letters}${rowIdx + 1}`;
}

function buildWorksheetXml(rows: readonly (readonly string[])[]): string {
  const rowXml = rows
    .map((cells, rIdx) => {
      const cellXml = cells
        .map((val, cIdx) => {
          const ref = colRef(cIdx, rIdx);
          return `<c r="${ref}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>`;
        })
        .join('');
      return `<row r="${rIdx + 1}">${cellXml}</row>`;
    })
    .join('');

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<sheetData>${rowXml}</sheetData>` +
    '</worksheet>'
  );
}

export function buildXlsxWorkbookBlob(
  sheets: readonly { name: string; rows: readonly (readonly string[])[] }[],
): Blob {
  const files: Record<string, Uint8Array> = {};

  const sheetOverrides = sheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join('');

  files['[Content_Types].xml'] = strToU8(
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      sheetOverrides +
      '</Types>',
  );

  files['_rels/.rels'] = strToU8(
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>',
  );

  const wbSheets = sheets
    .map((s, i) => `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join('');

  files['xl/workbook.xml'] = strToU8(
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      `<sheets>${wbSheets}</sheets>` +
      '</workbook>',
  );

  const wbRels = sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
    )
    .join('');

  files['xl/_rels/workbook.xml.rels'] = strToU8(
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      wbRels +
      '</Relationships>',
  );

  sheets.forEach((s, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(buildWorksheetXml(s.rows));
  });

  const zipped = zipSync(files, { level: 0 });
  return new Blob([new Uint8Array(zipped)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadBulkTemplate(
  mode: BulkImportMode,
  format: 'csv' | 'xlsx',
  options?: { sampleAdmId?: string },
): void {
  const isAssign = mode === 'assign';
  const headers = isAssign ? ASSIGN_TEMPLATE_HEADERS : REGISTER_TEMPLATE_HEADERS;
  const sampleAdm = options?.sampleAdmId ?? (isAssign ? '<SHORTCODE>0042' : '');
  const sampleRow = isAssign
    ? [sampleAdm, 'Class 6', 'A']
    : [
        'Aarav Sharma',
        'Class 6',
        'A',
        sampleAdm,
        'ADM-0042',
        'UniqueStudentPass@26',
        '',
        'Rajesh Sharma',
        '9876543210',
        '12 MG Road',
        'UniqueParentPass@26',
      ];

  const instructions: string[][] = isAssign
    ? [
        ['Field', 'Required', 'Description'],
        [
          'Admission ID',
          'Yes',
          'Existing student admission ID (e.g. school shortcode + digits; leading zeros preserved as text).',
        ],
        ['Class', 'Yes', 'Exact class name in your school (e.g. Class 6).'],
        ['Section', 'Yes', 'Exact section name belonging to that class (e.g. A).'],
        [
          'school_id',
          'Auto',
          'Automatically injected from your authenticated School Admin session.',
        ],
      ]
    : [
        ['Field', 'Required', 'Description'],
        ['Student Name', 'Yes', 'Full name of the student.'],
        ['Class', 'Yes', 'Exact class name in your school.'],
        ['Section', 'Yes', 'Exact section name belonging to that class.'],
        [
          'Admission ID',
          'No',
          'Optional custom admission ID (school shortcode + numeric suffix). Leave blank for backend auto-generation.',
        ],
        ['Admission Number', 'No', 'Optional admission register number (leading zeros preserved).'],
        [
          'Password',
          'Yes',
          'Unique student password (min 6 characters; shared default Lms@123 is disallowed).',
        ],
        [
          'Existing Parent ID',
          'No',
          'Positive integer parent ID in your school. Mutually exclusive with new Parent Name/Mobile/Address/Password.',
        ],
        [
          'Parent Name',
          'No',
          'Required when registering a new parent (leave Existing Parent ID blank).',
        ],
        [
          'Parent Mobile',
          'No',
          'Required when registering a new parent (7-15 digits stored as text).',
        ],
        ['Parent Address', 'No', 'Optional parent address for new parent registration.'],
        [
          'Parent Password',
          'No',
          'Required when registering a new parent (min 6 characters; shared default Lms@123 is disallowed).',
        ],
        [
          'school_id',
          'Auto',
          'Automatically injected from your authenticated School Admin session.',
        ],
      ];

  const baseName = isAssign
    ? 'lms-bulk-assign-students-template'
    : 'lms-bulk-register-students-template';

  if (format === 'csv') {
    const csv = buildSafeCsv(headers, [sampleRow]);
    triggerFileDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${baseName}.csv`);
    return;
  }

  const blob = buildXlsxWorkbookBlob([
    { name: 'Template', rows: [Array.from(headers), sampleRow] },
    { name: 'Instructions', rows: instructions },
  ]);
  triggerFileDownload(blob, `${baseName}.xlsx`);
}

function matrixToRawRows(matrix: readonly (readonly unknown[])[]): {
  headers: string[];
  rawRows: BulkImportRawRow[];
} {
  if (matrix.length === 0) {
    throw new Error('The spreadsheet contains no rows.');
  }
  const headers = matrix[0]!.map((cell) =>
    cell === null || cell === undefined ? '' : String(cell).trim(),
  );
  if (headers.every((h) => h.length === 0)) {
    throw new Error('The header row is empty.');
  }

  const dataRows = matrix
    .slice(1)
    .filter((row) =>
      row.some((cell) => cell !== null && cell !== undefined && String(cell).trim().length > 0),
    );

  if (dataRows.length === 0) {
    throw new Error('No data rows found beneath the header row.');
  }
  if (dataRows.length > MAX_BULK_ROWS) {
    throw new Error(`Maximum ${MAX_BULK_ROWS} rows per import allowed (found ${dataRows.length}).`);
  }

  const rawRows: BulkImportRawRow[] = dataRows.map((row, idx) => {
    const cells: Record<string, string> = {};
    headers.forEach((h, cIdx) => {
      if (!h) return;
      const val = row[cIdx];
      cells[h] = val === null || val === undefined ? '' : String(val).trim();
    });
    return { rowNumber: idx + 2, cells };
  });

  return { headers, rawRows };
}

async function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read file text.'));
    reader.readAsText(file);
  });
}

async function readFileBytes(file: File): Promise<Uint8Array> {
  if (typeof file.arrayBuffer === 'function') {
    return new Uint8Array(await file.arrayBuffer());
  }
  return new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result instanceof ArrayBuffer) {
        resolve(new Uint8Array(reader.result));
      } else {
        reject(new Error('Unable to read spreadsheet bytes.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read spreadsheet bytes.'));
    reader.readAsArrayBuffer(file);
  });
}

export async function parseBulkSpreadsheetFile(file: File): Promise<{
  headers: string[];
  rawRows: BulkImportRawRow[];
}> {
  const fileError = validateUploadFile(file);
  if (fileError) {
    throw new Error(fileError);
  }

  if (file.name.toLowerCase().endsWith('.csv')) {
    const text = await readFileText(file);
    const matrix = parseCsvText(text);
    return matrixToRawRows(matrix);
  }

  const bytes = await readFileBytes(file);
  const rows = await readSheet(bytes);
  return matrixToRawRows(rows);
}
