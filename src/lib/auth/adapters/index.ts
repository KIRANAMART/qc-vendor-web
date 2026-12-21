import { getAuthMode } from '../config';
import type { VendorAuthAdapter } from '../types';
import { createLaravelAuthAdapter } from './laravel';
import { mockAuthAdapter } from './mock';

let laravel: VendorAuthAdapter | undefined;

export function getAuthAdapter(): VendorAuthAdapter {
  switch (getAuthMode()) {
    case 'mock':
      return mockAuthAdapter;
    case 'laravel':
      laravel ??= createLaravelAuthAdapter();
      return laravel;
  }
}
