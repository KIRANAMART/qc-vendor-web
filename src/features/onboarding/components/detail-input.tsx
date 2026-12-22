'use client';

import { SelectField, TextField } from '@kiranamart/ui-web';
import type { ReactNode } from 'react';
import { CheckboxListField } from '@/components/form/checkbox-list-field';
import { CodeField } from '@/components/form/code-field';
import { RadioCardsField } from '@/components/form/radio-cards-field';
import type { DetailName, DetailValues } from '../config/details';
import { BUSINESS_TYPES, DELIVERY_CHOICES, PRODUCT_GROUPS } from '@/config/business-labels';
import { ADDRESS_PROOFS, toChoices } from '../config/labels';
import { panFromGstin } from '../lib/details';
import { indiaDay } from '@/lib/format';
import { LICENCE_MIN_DAYS } from '../schemas/details';
import type { OwnApplication } from '../types';
import { CityField } from './city-field';

export interface DetailContext {
  application: OwnApplication;
  values: DetailValues;
}

const licenceNumber = (
  <CodeField label='Licence number' placeholder='14 digits' length={14} digitsOnly />
);
const validUntil = () => (
  <TextField label='Valid until' type='date' min={indiaDay(LICENCE_MIN_DAYS)} />
);

/** The one input of each detail: used by the registration steps and by "Changes requested". */
const INPUTS: Record<DetailName, (context: DetailContext) => ReactNode> = {
  shop_name: () => (
    <TextField
      label='Shop name'
      placeholder='e.g. Sri Lakshmi Stores'
      description='Customers see this'
      autoComplete='organization'
      maxLength={60}
    />
  ),
  legal_name: () => (
    <TextField label='Legal name' placeholder='As on the GST certificate' maxLength={120} />
  ),
  business_type: () => (
    <SelectField
      label='Business type'
      placeholder='Pick a type'
      options={toChoices(BUSINESS_TYPES)}
    />
  ),
  city_id: ({ application }) => <CityField saved={application.business} />,
  building_street: () => (
    <TextField
      label='Building and street'
      placeholder='Shop number, building, street'
      autoComplete='address-line1'
      maxLength={160}
    />
  ),
  area: () => (
    <TextField
      label='Area'
      placeholder='e.g. Jayanagar'
      autoComplete='address-line2'
      maxLength={60}
    />
  ),
  pincode: () => <CodeField label='Pincode' placeholder='6 digits' length={6} digitsOnly />,
  sells: () => <CheckboxListField label='What do you sell?' options={toChoices(PRODUCT_GROUPS)} />,
  delivery_mode: () => (
    <RadioCardsField
      label='Who delivers your orders?'
      options={DELIVERY_CHOICES}
      className='md:grid-cols-3'
    />
  ),
  owner_name: () => (
    <TextField
      label='Full name'
      placeholder='As on the PAN card'
      autoComplete='name'
      maxLength={120}
    />
  ),
  owner_email: () => (
    <TextField
      label='Email'
      type='email'
      placeholder='name@example.com'
      description='We send your status here and by SMS'
      autoComplete='email'
      maxLength={191}
    />
  ),
  gstin: () => <CodeField label='GSTIN' placeholder='15 letters and numbers' length={15} />,
  pan: ({ values }) => (
    <CodeField
      label='PAN'
      placeholder='e.g. ABCDE1234F'
      description={
        values.pan !== '' && values.pan === panFromGstin(values.gstin)
          ? 'Filled from your GSTIN'
          : 'Fills in from your GSTIN'
      }
      length={10}
    />
  ),
  fssai_number: () => licenceNumber,
  fssai_valid_until: validUntil,
  address_proof_type: () => (
    <SelectField
      label='Type of proof'
      placeholder='Pick a type'
      options={toChoices(ADDRESS_PROOFS)}
    />
  ),
  drug_licence_number: () => (
    <TextField label='Licence number' placeholder='As printed' autoComplete='off' maxLength={50} />
  ),
  drug_licence_valid_until: validUntil,
  bank_account_name: () => (
    <TextField
      label='Account holder name'
      placeholder='As the bank has it'
      description='Your name, or the business name'
      autoComplete='off'
      maxLength={120}
    />
  ),
  bank_account_number: ({ application }) => {
    const saved = application.bank.bank_account_number;
    return (
      <CodeField
        label='Account number'
        placeholder={saved ?? '9 to 18 digits'}
        description={saved ? `Saved: ${saved}. Leave empty to keep it.` : undefined}
        length={18}
        digitsOnly
      />
    );
  },
  bank_account_number_confirmation: () => (
    <CodeField
      label='Type the account number again'
      placeholder='Same number again'
      length={18}
      digitsOnly
    />
  ),
  bank_ifsc: () => (
    <CodeField
      label='IFSC'
      placeholder='e.g. ABCD0123456'
      description='11 letters and numbers, printed on the cheque'
      length={11}
    />
  )
};

export function DetailInput({ name, context }: { name: DetailName; context: DetailContext }) {
  return INPUTS[name](context);
}
