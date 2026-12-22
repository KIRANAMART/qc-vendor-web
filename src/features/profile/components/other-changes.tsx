export function OtherChanges({ isOwner }: { isOwner: boolean }) {
  return (
    <section className='bg-muted flex flex-col gap-1 rounded-xl border p-4 text-sm'>
      <h2 className='font-semibold'>Something else changed?</h2>
      <p>
        {isOwner
          ? "We checked business, owner and bank details with documents, so you can't change them here. Contact partner support."
          : 'We checked the business details with documents, so the owner has to contact partner support.'}
      </p>
    </section>
  );
}
