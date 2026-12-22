import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@kiranamart/ui-web';

/** A time in steps of 15 minutes, always 24-hour. */
export function TimeSelect({
  label,
  placeholder,
  times,
  value,
  invalid,
  describedBy,
  onChange
}: {
  label: string;
  placeholder: string;
  times: string[];
  value: string;
  invalid: boolean;
  describedBy?: string;
  onChange: (time: string) => void;
}) {
  return (
    <Select value={value || null} onValueChange={(time) => time && onChange(time as string)}>
      <SelectTrigger
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className='w-24'
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className='max-h-72'>
        <SelectGroup>
          {times.map((time) => (
            <SelectItem key={time} value={time}>
              {time}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
