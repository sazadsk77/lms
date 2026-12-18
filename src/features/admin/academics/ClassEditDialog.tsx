import { useEffect, useState } from 'react';
import type { AcademicClassSummary } from '@/api/contracts/academics';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Alert } from '@/components/ui/Feedback';
import { FormActions, FormField } from '@/components/ui/Form';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/SelectionControls';

export interface ClassEditDialogProps {
  academicClass: AcademicClassSummary | null;
  onClose: () => void;
}

export function ClassEditDialog({ academicClass, onClose }: ClassEditDialogProps) {
  const [className, setClassName] = useState('');
  const [medium, setMedium] = useState('');

  useEffect(() => {
    if (academicClass) {
      setClassName(academicClass.className);
      setMedium((academicClass.medium ?? '').toLowerCase());
    }
  }, [academicClass]);

  return (
    <Dialog
      open={Boolean(academicClass)}
      onClose={onClose}
      title="Edit Class"
      description="Update class name and academic medium."
    >
      {academicClass ? (
        <div className="space-y-4">
          <Alert variant="warning" title="Backend support pending">
            Class editing is currently disabled because the backend API does not yet support{' '}
            <code>PUT /onboard_class.php</code>.
          </Alert>

          <FormField label="Class Name" htmlFor="edit-class-name" required>
            <Input
              id="edit-class-name"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              disabled
            />
          </FormField>

          <FormField label="Medium" htmlFor="edit-class-medium">
            <Select
              id="edit-class-medium"
              value={medium}
              onChange={(e) => setMedium(e.target.value)}
              disabled
            >
              <option value="">Not specified</option>
              <option value="english">English</option>
              <option value="telugu">Telugu</option>
            </Select>
          </FormField>

          <FormActions>
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button type="button" disabled title="Backend support pending: PUT /onboard_class.php">
              Save Changes
            </Button>
          </FormActions>
        </div>
      ) : null}
    </Dialog>
  );
}
