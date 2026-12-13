import Link from 'next/link';

// Portal name, links to the overview.
export function BrandLink() {
  return (
    <Link href='/' className='text-primary text-lg font-extrabold tracking-tight'>
      KiranaMart Vendor
    </Link>
  );
}
