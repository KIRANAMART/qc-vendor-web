'use client';

import { useMutation } from '@tanstack/react-query';
import { browserApi } from '@/lib/api/browser-client';
import { unwrap } from '@/lib/api/unwrap';
import { openLink } from '@/lib/open-link';

/** Opens the file as it was sent, or its left-out rows. Each time a fresh link of 5 minutes. */
export const useOpenStockFile = (id: string) =>
  useMutation({
    mutationFn: async (which: 'original' | 'errors') => {
      const params = { path: { stock_file: id } };
      const { data } = await unwrap(
        which === 'original'
          ? browserApi().GET('/inventory/stock-files/{stock_file}/file', { params })
          : browserApi().GET('/inventory/stock-files/{stock_file}/error-file', { params })
      );
      openLink(data.url, data.file_name);
    }
  });
