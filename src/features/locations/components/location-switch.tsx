'use client';

import { toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { Switch } from '@/components/switch';
import { failureText } from '@/lib/api/failure-text';
import { useSwitchOnLocation } from '../api/use-switch-on-location';
import type { OwnLocation } from '../types';
import { SwitchOffDialog } from './switch-off-dialog';

/** Starts orders straight away, asks before it stops them (VND-W4.2). */
export function LocationSwitch({ location }: { location: OwnLocation }) {
  const switchOn = useSwitchOnLocation(location.id);
  const [asking, setAsking] = useState(false);
  const { name } = location;

  const start = async () => {
    try {
      await switchOn.mutateAsync();
      toast.success(`${name} is taking orders`);
    } catch (error) {
      toast.error(failureText(`switch on ${name}`, error));
    }
  };

  return (
    <>
      <Switch
        checked={location.status === 'open'}
        disabled={switchOn.isPending}
        label={`Taking orders at ${name}`}
        onChange={(on) => (on ? void start() : setAsking(true))}
      />
      <SwitchOffDialog location={location} open={asking} onOpenChange={setAsking} />
    </>
  );
}
