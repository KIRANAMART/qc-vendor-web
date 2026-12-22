/** Two fields next to each other from 768 px, one column on phones. */
export function FieldRow({ children }: { children: React.ReactNode }) {
  return <div className='grid items-start gap-5 md:grid-cols-2 md:gap-4'>{children}</div>;
}
