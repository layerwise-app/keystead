import { useState, type ReactNode } from 'react';
import { Button } from '~/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '~/components/ui/dialog';

export function Confirm({
  open,
  onClose,
  title,
  text,
  action,
  onConfirm
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  text: ReactNode;
  action: string;
  onConfirm: () => unknown;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false}>
        <div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className='mt-2'>{text}</DialogDescription>
        </div>
        <div className='flex justify-end gap-2'>
          <Button variant='ghost' size='sm' onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant='destructive'
            size='sm'
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onConfirm();
              setBusy(false);
              onClose();
            }}
          >
            {action}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
