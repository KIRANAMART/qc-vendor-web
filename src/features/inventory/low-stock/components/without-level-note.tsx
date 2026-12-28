import { FormAlert } from '@/features/auth/components/form-alert';

export function WithoutLevelNote({ count, onSet }: { count: number; onSet?: () => void }) {
  if (count === 0) return null;
  return (
    <FormAlert tone='info'>
      <strong>
        {count === 1 ? '1 product has' : `${count} products have`} no low stock level.
      </strong>{' '}
      {count === 1 ? 'It shows' : 'They show'} here only when out of stock.{' '}
      {onSet && (
        <button
          type='button'
          className='text-primary cursor-pointer font-medium underline underline-offset-4'
          onClick={onSet}
        >
          Set levels
        </button>
      )}
    </FormAlert>
  );
}
