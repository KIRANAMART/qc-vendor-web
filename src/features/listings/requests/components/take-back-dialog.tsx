'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  toast
} from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { FormAlert } from '@/features/auth/components/form-alert';
import { ApiError } from '@/lib/api/api-error';
import { failureText } from '@/lib/api/failure-text';
import { REQUESTS_PATH } from '../../shared/lib/paths';
import type { ProductRequest } from '../../types';
import { useTakeBackRequest } from '../api/use-take-back-request';

export function TakeBackDialog({
  request,
  onClose,
  onTooLate
}: {
  request: ProductRequest;
  onClose: () => void;
  /** Our staff decided in the meantime. */
  onTooLate: () => void;
}) {
  const router = useRouter();
  const takeBack = useTakeBackRequest(request.id);
  // Stays locked while the list opens.
  const busy = takeBack.isPending || takeBack.isSuccess;
  const submit = () =>
    takeBack.mutate(undefined, {
      onSuccess: () => {
        toast.success('Request taken back');
        router.push(REQUESTS_PATH);
      },
      onError: (error) => {
        if (error instanceof ApiError && error.code === 'PRODUCT_REQUEST_ALREADY_DECIDED') {
          onTooLate();
        }
      }
    });
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Take this request back?</DialogTitle>
          <DialogDescription>
            We stop checking it. You can change it and send it again at any time, your answers are
            kept.
          </DialogDescription>
        </DialogHeader>
        {takeBack.error && <FormAlert>{failureText('take it back', takeBack.error)}</FormAlert>}
        <DialogFooter>
          <Button variant='outline' disabled={busy} onClick={onClose}>
            Keep waiting
          </Button>
          <Button loading={busy} onClick={submit}>
            {busy ? 'Taking back…' : 'Take back'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
