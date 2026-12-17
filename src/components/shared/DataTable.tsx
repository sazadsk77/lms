import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/Feedback';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/NavigationPrimitives';
import { Checkbox } from '@/components/ui/SelectionControls';
import { cn } from '@/utils/cn';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[];
  data: readonly T[];
  getRowId: (row: T) => string | number;
  isLoading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  filterRow?: (row: T, query: string) => boolean;
  pageSize?: number;
  selectable?: boolean;
  selectedIds?: readonly (string | number)[];
  onSelectionChange?: (ids: (string | number)[]) => void;
  renderRowActions?: (row: T) => ReactNode;
  caption?: string;
}

export function DataTable<T>({
  columns,
  data,
  getRowId,
  isLoading = false,
  errorMessage = null,
  onRetry,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items to display right now.',
  searchable = false,
  searchPlaceholder = 'Search...',
  filterRow,
  pageSize,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  renderRowActions,
  caption,
}: DataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const filteredData = useMemo(() => {
    if (!searchable || !search.trim() || !filterRow) {
      return data;
    }
    const q = search.trim().toLowerCase();
    return data.filter((row) => filterRow(row, q));
  }, [data, searchable, search, filterRow]);

  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return filteredData;
    const extractor = col.sortValue;
    return [...filteredData].sort((a, b) => {
      const av = extractor(a);
      const bv = extractor(b);
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filteredData, columns, sortKey, sortDir]);

  const totalPages =
    pageSize && pageSize > 0 ? Math.max(1, Math.ceil(sortedData.length / pageSize)) : 1;
  const currentPage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    if (!pageSize || pageSize <= 0) return sortedData;
    const start = (currentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, pageSize, currentPage]);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2 rounded-lg border border-border bg-surface p-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} {...(onRetry ? { onRetry } : {})} />;
  }

  const allVisibleIds = visibleRows.map(getRowId);
  const allSelected =
    allVisibleIds.length > 0 && allVisibleIds.every((id) => selectedIds.includes(id));

  const toggleAllVisible = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      onSelectionChange(selectedIds.filter((id) => !allVisibleIds.includes(id)));
    } else {
      const merged = new Set([...selectedIds, ...allVisibleIds]);
      onSelectionChange([...merged]);
    }
  };

  const toggleRow = (id: string | number) => {
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((item) => item !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  return (
    <div className="space-y-3">
      {searchable ? (
        <div className="max-w-xs">
          <Input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
        </div>
      ) : null}

      {visibleRows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="w-full overflow-x-auto rounded-lg border border-border bg-surface shadow-xs">
          <table className="w-full border-collapse text-left text-sm">
            {caption ? <caption className="sr-only">{caption}</caption> : null}
            <thead className="border-b border-border bg-surface-muted text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <tr>
                {selectable ? (
                  <th className="w-10 px-3 py-3">
                    <Checkbox
                      aria-label="Select all visible rows"
                      checked={allSelected}
                      onChange={toggleAllVisible}
                    />
                  </th>
                ) : null}
                {columns.map((col) => (
                  <th key={col.key} className={cn('px-4 py-3 whitespace-nowrap', col.className)}>
                    {col.sortable && col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex cursor-pointer items-center gap-1 hover:text-foreground"
                      >
                        {col.header}
                        {sortKey === col.key ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                ))}
                {renderRowActions ? (
                  <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visibleRows.map((row) => {
                const rowId = getRowId(row);
                return (
                  <tr
                    key={rowId}
                    className="transition-colors even:bg-surface-muted/25 hover:bg-surface-muted/60"
                  >
                    {selectable ? (
                      <td className="px-3 py-3">
                        <Checkbox
                          aria-label={`Select row ${rowId}`}
                          checked={selectedIds.includes(rowId)}
                          onChange={() => toggleRow(rowId)}
                        />
                      </td>
                    ) : null}
                    {columns.map((col) => (
                      <td key={col.key} className={cn('px-4 py-3 text-foreground', col.className)}>
                        {col.render(row)}
                      </td>
                    ))}
                    {renderRowActions ? (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {renderRowActions(row)}
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pageSize ? (
        <Pagination page={currentPage} totalPages={totalPages} onPageChange={setPage} />
      ) : null}
    </div>
  );
}
