import { Card, CardDescription, CardHeader, CardTitle } from '@kiranamart/ui-web';
import Link from 'next/link';
import { VENDOR_MODULES } from '@/config/modules';

// One card per module (except the overview itself), linking to its page.
export function ModuleCards() {
  const modules = VENDOR_MODULES.filter((m) => m.code !== 'overview');
  return (
    <ul className='grid gap-4 sm:grid-cols-2'>
      {modules.map(({ code, label, summary, href, icon: Icon }) => (
        <li key={code}>
          <Link
            href={href}
            aria-label={label}
            className='focus-visible:ring-ring/50 block rounded-xl outline-none focus-visible:ring-3'
          >
            <Card className='hover:bg-muted h-full transition-colors'>
              <CardHeader>
                <Icon aria-hidden='true' className='text-primary size-6' />
                <CardTitle>{label}</CardTitle>
                <CardDescription>{summary}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
