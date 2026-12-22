import type { Metadata } from 'next';
import { LocationEdit } from '@/features/locations/components/location-edit';
import { locationEditPath } from '@/features/locations/lib/paths';
import { LOCATIONS_MANAGE } from '@/lib/auth/permissions';
import { requirePermission } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Edit location' };

// VND-W4.2 edit a location (owner only). Another vendor's id shows "Location not found".
export default async function EditLocationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission(LOCATIONS_MANAGE, locationEditPath(id));
  return <LocationEdit id={id} />;
}
