import { Field, FieldDescription, FieldLabel, Input } from '@kiranamart/ui-web';

/** The city of the registration: shown, never sent. */
export function CityBox({ city }: { city: string }) {
  return (
    <Field data-disabled>
      <FieldLabel htmlFor='city'>City</FieldLabel>
      <Input id='city' value={city} disabled aria-describedby='city-description' />
      <FieldDescription id='city-description'>Same for all your locations</FieldDescription>
    </Field>
  );
}
