import { TitledCard } from '@/components/titled-card';
import { LOCATIONS_PATH } from '@/features/locations/lib/paths';
import { getModule } from '@/config/modules';
import type { OwnProfile } from '../types';
import { SetupStep } from './setup-step';

/** What is left before the first order. */
export function SetupCard({
  setup,
  canManage
}: {
  setup: OwnProfile['setup'];
  canManage: boolean;
}) {
  if (setup.password_set && setup.location_ready) return null;
  return (
    <TitledCard title='Get ready to sell'>
      <ul className='divide-y'>
        <SetupStep done={setup.password_set} title='Set your password' />
        <SetupStep
          done={setup.location_ready}
          title='Add your shop location'
          text='With opening hours and delivery area'
          link={canManage ? { href: LOCATIONS_PATH, label: 'Go to locations' } : undefined}
        />
        <SetupStep
          done={false}
          title='Add your products'
          text='Pick them from our catalog'
          link={{ href: getModule('products').href, label: 'Go to products' }}
        />
      </ul>
    </TitledCard>
  );
}
