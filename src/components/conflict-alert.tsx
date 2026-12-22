import { Button } from '@kiranamart/ui-web';
import type { ReactNode } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';

/** 409 version conflict: somebody else saved first. The form stays readable until Reload. */
export function ConflictAlert({
  children,
  onReload,
  reloading
}: {
  children: ReactNode;
  onReload: () => void;
  reloading: boolean;
}) {
  return (
    <FormAlert tone='warning' className='flex flex-wrap items-center gap-x-3 gap-y-2'>
      <span>
        <strong>{children}</strong> Your changes are not saved.
      </span>
      <Button type='button' variant='outline' size='sm' loading={reloading} onClick={onReload}>
        Reload
      </Button>
    </FormAlert>
  );
}
