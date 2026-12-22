'use client';

import { useRegistrationStep } from '../hooks/use-registration-step';
import type { OwnApplication } from '../types';
import { FieldRow } from '@/components/form/field-row';
import { StepFrame } from './step-frame';

/** Step 1. What they sell decides which licences step 3 asks for. */
export function BusinessStep({ application }: { application: OwnApplication }) {
  const step = useRegistrationStep(application, 'business');
  const { field } = step.form;
  return (
    <StepFrame step={step} title='Your business'>
      <FieldRow>
        {field('shop_name')}
        {field('legal_name')}
        {field('business_type')}
        {field('city_id')}
      </FieldRow>
      {field('building_street')}
      <FieldRow>
        {field('area')}
        {field('pincode')}
      </FieldRow>
      {field('sells')}
      {field('delivery_mode')}
    </StepFrame>
  );
}
