const THINGS = [
  'GST certificate and PAN card',
  'FSSAI licence, if you sell food',
  'Drug licence, if you sell medicines',
  'Proof of your shop address',
  'Cancelled cheque or passbook page'
];

/** What to have at hand before anyone starts typing. */
export function KeepReady() {
  return (
    <section
      aria-labelledby='keep-ready'
      className='bg-muted flex flex-col gap-2 rounded-xl p-4 text-sm md:p-5'
    >
      <h2 id='keep-ready' className='text-base font-semibold'>
        Keep these ready
      </h2>
      <ul className='list-disc space-y-1 pl-5'>
        {THINGS.map((thing) => (
          <li key={thing}>{thing}</li>
        ))}
      </ul>
      <p className='text-muted-foreground'>
        You need a GSTIN to sell here. Photos from your phone are fine.
      </p>
    </section>
  );
}
