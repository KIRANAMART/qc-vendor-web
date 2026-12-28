'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { indiaDay } from '@/lib/format';
import { openLink } from '@/lib/open-link';
import type { DownloadChoice } from './use-download-size';

const fileName = (location: string) => {
  const name = location
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '');
  return `stock-${name ? `${name}-` : ''}${indiaDay()}.csv`;
};

/** GET /inventory/stock/download: a CSV that can be changed and uploaded again. */
export const useDownloadStock = () =>
  useMutation({
    mutationFn: async ({ query, location }: { query: DownloadChoice; location: string }) => {
      const csv = await unwrap(
        browserApi().GET('/inventory/stock/download', { params: { query }, parseAs: 'blob' })
      );
      const url = URL.createObjectURL(csv as unknown as Blob);
      openLink(url, fileName(location));
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    }
  });
