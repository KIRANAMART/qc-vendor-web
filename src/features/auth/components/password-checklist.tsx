import { cn } from '@kiranamart/ui-web';
import { Check, Circle } from 'lucide-react';
import { PASSWORD_RULES } from '@/lib/auth/password-policy';

/** Live rules under "New password" (IAM-W6.1): each turns green once met. */
export function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul aria-label='Password rules' className='flex flex-wrap gap-x-4 gap-y-1 text-xs'>
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(password);
        const Icon = ok ? Check : Circle;
        return (
          <li
            key={rule.id}
            className={cn('flex items-center gap-1', ok ? 'text-primary' : 'text-muted-foreground')}
          >
            <Icon aria-hidden='true' className='size-3.5' />
            {rule.label}
            <span className='sr-only'>{ok ? ' (done)' : ' (not yet)'}</span>
          </li>
        );
      })}
    </ul>
  );
}
