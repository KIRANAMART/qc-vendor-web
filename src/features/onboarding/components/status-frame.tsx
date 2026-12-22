'use client';

import { useExit } from '../hooks/use-exit';
import type { OwnApplication } from '../types';
import { RegistrationFrame } from './registration-frame';
import { SessionHeader } from './session-header';

/** Around the status pages where nothing is typed. */
export function StatusFrame({
  application,
  children
}: {
  application: OwnApplication;
  children: React.ReactNode;
}) {
  const { exit, exiting } = useExit();
  return (
    <RegistrationFrame
      header={
        <SessionHeader
          phone={application.owner.owner_phone}
          disabled={exiting}
          onExit={() => void exit()}
        />
      }
    >
      {children}
    </RegistrationFrame>
  );
}
