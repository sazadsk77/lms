import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { RadioGroup } from '@/components/ui/SelectionControls';
import type { BackendRole } from '@/types/roles';

export interface RoleOption {
  role: BackendRole;
  label: string;
  description?: string;
}

export interface RoleSelectionDialogProps {
  open: boolean;
  onClose: () => void;
  roles: readonly RoleOption[];
  onSelectRole: (role: BackendRole) => void;
  isLoading?: boolean;
}

export function RoleSelectionDialog({
  open,
  onClose,
  roles,
  onSelectRole,
  isLoading = false,
}: RoleSelectionDialogProps) {
  const [selected, setSelected] = useState<string>(roles[0]?.role ?? '');

  useEffect(() => {
    if (open) {
      setSelected(roles[0]?.role ?? '');
    }
  }, [open, roles]);

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!isLoading) onClose();
      }}
      title="Select Account Role"
      description="Multiple roles match this mobile number. Choose how you want to continue."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            disabled={!selected || isLoading}
            isLoading={isLoading}
            onClick={() => {
              if (selected && !isLoading) {
                onSelectRole(selected as BackendRole);
              }
            }}
          >
            Continue
          </Button>
        </>
      }
    >
      <RadioGroup
        name="account-role"
        aria-label="Account role"
        value={selected}
        onChange={setSelected}
        options={roles.map((r) => ({
          value: r.role,
          label: r.label,
          ...(r.description ? { description: r.description } : {}),
        }))}
      />
    </Dialog>
  );
}
