import Link from 'next/link';
import { requestPath } from '../../shared/lib/paths';
import type { RequestListItem } from '../../types';

export function RequestLink({ request }: { request: RequestListItem }) {
  return (
    <Link
      href={requestPath(request.number)}
      className='font-semibold underline-offset-4 hover:underline'
    >
      {request.name}
    </Link>
  );
}
