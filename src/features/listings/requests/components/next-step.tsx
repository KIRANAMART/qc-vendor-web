import Link from 'next/link';
import { sendAgainPath } from '../../shared/lib/paths';
import type { RequestListItem } from '../../types';
import { nextStep } from '../lib/next-step';

export function NextStep({
  request,
  canManage = false
}: {
  request: RequestListItem;
  canManage?: boolean;
}) {
  const text = nextStep(request);
  return request.can_send_again && canManage ? (
    <Link
      href={sendAgainPath(request.number)}
      aria-label={`Send ${request.name} again`}
      className='text-primary font-medium underline underline-offset-4'
    >
      {text}
    </Link>
  ) : (
    <span className='text-muted-foreground'>{request.can_send_again ? '' : text}</span>
  );
}
