import { Check, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { normalizeApiError } from '@/api/client/errorNormalizer';
import type { CatalogDeleteRequest } from '@/api/contracts/catalog';
import { DataTable, type DataTableColumn } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/DataDisplay';
import { Dialog } from '@/components/ui/Dialog';
import { Alert, useToast } from '@/components/ui/Feedback';
import { Select } from '@/components/ui/SelectionControls';
import { useCatalogMutations } from '@/features/catalog/hooks/useCatalogQueries';

export interface DeleteRequestsPanelProps {
  requests: readonly CatalogDeleteRequest[];
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  schoolId: number | null;
  canManage: boolean;
}

export function DeleteRequestsPanel({
  requests,
  isLoading,
  error,
  onRetry,
  schoolId,
  canManage,
}: DeleteRequestsPanelProps) {
  const { addToast } = useToast();
  const { approveDeleteMutation, rejectDeleteMutation } = useCatalogMutations(schoolId);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [confirmAction, setConfirmAction] = useState<{
    type: 'approve' | 'reject';
    request: CatalogDeleteRequest;
  } | null>(null);

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'all') return requests;
    return requests.filter((r) => r.status.toLowerCase() === statusFilter);
  }, [requests, statusFilter]);

  const handleConfirm = async () => {
    if (!confirmAction) return;
    const { type, request } = confirmAction;
    try {
      if (type === 'approve') {
        if (approveDeleteMutation.isPending) return;
        await approveDeleteMutation.mutateAsync({
          request_id: request.id,
          ...(request.schoolId !== null
            ? { school_id: request.schoolId }
            : schoolId !== null
              ? { school_id: schoolId }
              : {}),
        });
        addToast({
          title: 'Deletion approved',
          description: `Folder ${request.folderName} has been permanently deleted.`,
          variant: 'success',
        });
      } else {
        if (rejectDeleteMutation.isPending) return;
        await rejectDeleteMutation.mutateAsync({ request_id: request.id });
        addToast({
          title: 'Request rejected',
          description: `Deletion request for ${request.folderName} was rejected.`,
          variant: 'success',
        });
      }
      setConfirmAction(null);
    } catch {
      // Surfaced in Alert below.
    }
  };

  const columns: readonly DataTableColumn<CatalogDeleteRequest>[] = [
    {
      key: 'folderName',
      header: 'Folder',
      sortable: true,
      sortValue: (row) => row.folderName.toLowerCase(),
      render: (row) => <span className="font-medium text-foreground">{row.folderName}</span>,
    },
    {
      key: 'teacherName',
      header: 'Requested By',
      render: (row) => row.teacherName ?? 'Unknown',
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (row) => row.reason ?? '—',
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (row) => row.status.toLowerCase(),
      render: (row) => {
        const s = row.status.toLowerCase();
        const variant = s === 'approved' ? 'success' : s === 'rejected' ? 'destructive' : 'warning';
        return (
          <Badge variant={variant} className="capitalize">
            {row.status}
          </Badge>
        );
      },
    },
  ];

  const activeError =
    confirmAction?.type === 'approve'
      ? approveDeleteMutation.error
      : confirmAction?.type === 'reject'
        ? rejectDeleteMutation.error
        : null;

  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <label
          htmlFor="delete-requests-status-filter"
          className="mb-1 block text-xs font-medium text-muted-foreground"
        >
          Filter by Status
        </label>
        <Select
          id="delete-requests-status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={filteredRequests}
        getRowId={(row) => row.id}
        isLoading={isLoading}
        errorMessage={error ? normalizeApiError(error).message : null}
        onRetry={onRetry}
        emptyTitle="No deletion requests"
        emptyDescription="There are no teacher folder deletion requests matching this filter."
        searchable
        searchPlaceholder="Search by folder, teacher, or reason..."
        filterRow={(row, q) =>
          row.folderName.toLowerCase().includes(q) ||
          (row.teacherName ?? '').toLowerCase().includes(q) ||
          (row.reason ?? '').toLowerCase().includes(q)
        }
        pageSize={10}
        caption="Folder deletion requests"
        renderRowActions={(row) => {
          const isPending = row.status.toLowerCase() === 'pending';
          if (!canManage || !isPending) return null;
          return (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  approveDeleteMutation.reset();
                  setConfirmAction({ type: 'approve', request: row });
                }}
                aria-label={`Approve deletion for ${row.folderName}`}
                leftIcon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Approve
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  rejectDeleteMutation.reset();
                  setConfirmAction({ type: 'reject', request: row });
                }}
                aria-label={`Reject deletion for ${row.folderName}`}
                leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Reject
              </Button>
            </div>
          );
        }}
      />

      <Dialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        title={
          confirmAction?.type === 'approve' ? 'Approve Folder Deletion' : 'Reject Deletion Request'
        }
        description={
          confirmAction?.type === 'approve'
            ? 'Approving this request permanently deletes the folder.'
            : 'Reject this folder deletion request.'
        }
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={confirmAction?.type === 'approve' ? 'destructive' : 'primary'}
              isLoading={approveDeleteMutation.isPending || rejectDeleteMutation.isPending}
              disabled={approveDeleteMutation.isPending || rejectDeleteMutation.isPending}
              onClick={() => void handleConfirm()}
            >
              {confirmAction?.type === 'approve' ? 'Confirm Approve & Delete' : 'Confirm Reject'}
            </Button>
          </div>
        }
      >
        {confirmAction ? (
          <div className="space-y-3 text-sm">
            {activeError ? (
              <Alert variant="destructive" title="Action failed">
                {normalizeApiError(activeError).message}
              </Alert>
            ) : null}
            <p>
              Folder: <strong>{confirmAction.request.folderName}</strong>
            </p>
            {confirmAction.request.reason ? (
              <p className="text-muted-foreground">Reason: {confirmAction.request.reason}</p>
            ) : null}
            {confirmAction.type === 'approve' ? (
              <Alert variant="warning" title="Irreversible action">
                Approving will permanently delete{' '}
                <strong>{confirmAction.request.folderName}</strong>.
              </Alert>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
