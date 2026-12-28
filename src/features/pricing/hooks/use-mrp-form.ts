'use client';

import { useState } from 'react';
import { usePhotoUploads } from '@/features/listings/requests/hooks/use-photo-uploads';
import type { FormPhoto } from '@/features/listings/requests/lib/values';
import { ApiError } from '@/lib/api/api-error';
import { failureText } from '@/lib/api/failure-text';
import { useSendMrpRequest } from '../api/use-send-mrp-request';
import { mrpProblems, mrpRequestSchema, type MrpProblems } from '../schemas/mrp-request';

/** The new MRP and its photo: checks, sending, and the answers of the server. */
export function useMrpForm({
  listingId,
  catalogMrp,
  onProblems,
  onSent
}: {
  listingId: string;
  catalogMrp: number;
  onProblems: () => void;
  onSent: () => void;
}) {
  const request = useSendMrpRequest();
  const [mrp, setMrp] = useState('');
  const [photo, setPhoto] = useState<FormPhoto | null>(null);
  const uploads = usePhotoUploads(setPhoto);
  /** Checked again with every change, but only after the first try. */
  const [tried, setTried] = useState(false);
  const [refused, setRefused] = useState<MrpProblems>({});

  const checked = mrpRequestSchema(catalogMrp).safeParse({ mrp, uploadId: photo?.id ?? '' });
  const problems = { ...(tried && !checked.success && mrpProblems(checked.error)), ...refused };
  const { error } = request;
  const atField = Object.keys(refused).length > 0;

  return {
    mrp,
    setMrp: (text: string) => {
      setMrp(text);
      setRefused(({ uploadId }) => (uploadId ? { uploadId } : {}));
    },
    photo,
    setPhoto: (next: FormPhoto | null) => {
      setPhoto(next);
      setRefused(({ mrp: old }) => (old ? { mrp: old } : {}));
    },
    uploads,
    problems,
    dirty: mrp !== '' || photo !== null || uploads.busy,
    pending: request.isPending,
    failure: error && !atField ? failureText('send the request', error) : null,
    submit: async () => {
      setTried(true);
      setRefused({});
      if (!checked.success) {
        onProblems();
        return;
      }
      try {
        const { data } = checked;
        await request.mutateAsync({
          listing_id: listingId,
          mrp_paise: data.mrp,
          upload_id: data.uploadId
        });
        onSent();
      } catch (problem) {
        const fields = refusedFields(problem);
        // A photo that is gone has to be added once more.
        if (fields.uploadId) setPhoto(null);
        setRefused(fields);
        onProblems();
      }
    }
  };
}

function refusedFields(error: unknown): MrpProblems {
  if (!(error instanceof ApiError)) return {};
  if (error.code === 'MRP_NOT_HIGHER') return { mrp: error.message };
  const mrp = error.fieldErrors.mrp_paise?.[0];
  const uploadId = error.fieldErrors.upload_id?.[0];
  return { ...(mrp && { mrp }), ...(uploadId && { uploadId }) };
}
