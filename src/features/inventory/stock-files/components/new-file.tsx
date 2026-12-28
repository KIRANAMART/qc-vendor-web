'use client';

import { Button, buttonVariants, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { FormAlert } from '@/features/auth/components/form-alert';
import type { OwnLocation } from '@/features/locations/types';
import { PlaceSelect } from '../../shared/components/place-select';
import { atLocation, STOCK_FILES_PATH, stockFilePath } from '../../shared/lib/paths';
import { applyFile } from '../api/apply-file';
import { useStockUpload } from '../hooks/use-stock-upload';
import { isOtherPlace, openStockFile, type ChosenFile } from '../lib/chosen-file';
import { ChosenFileBox } from './chosen-file-box';
import { FileDropZone } from './file-drop-zone';
import { FileTips } from './file-tips';
import { SaveStepper } from './save-stepper';

/** Step 1: which location, which file. Nothing is sent before "Check file". */
export function NewFile({
  locations,
  location,
  onPick
}: {
  locations: OwnLocation[];
  location: OwnLocation;
  onPick: (id: string) => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [chosen, setChosen] = useState<ChosenFile | null>(null);
  const [wrong, setWrong] = useState<{ name: string; problem: string } | null>(null);
  const upload = useStockUpload((file) => {
    applyFile(queryClient, file);
    router.push(stockFilePath(file.number));
  });
  const sending = upload.percent !== null;

  const choose = async (file: File) => {
    upload.clearProblem();
    const opened = await openStockFile(file);
    setChosen('problem' in opened ? null : opened);
    setWrong('problem' in opened ? { name: file.name, problem: opened.problem } : null);
  };
  const other = chosen && isOtherPlace(chosen.location, location.name) ? chosen.location : null;
  const named = other && locations.find(({ name }) => !isOtherPlace(other, name));

  return (
    <>
      <SaveStepper step={1} />
      <PlaceSelect
        locations={locations}
        value={location.id}
        disabled={sending || locations.length === 1}
        onPick={(id) => {
          upload.clearProblem();
          onPick(id);
        }}
      />
      {chosen ? (
        <ChosenFileBox
          chosen={chosen}
          percent={upload.percent}
          onCancel={upload.cancel}
          onRemove={() => {
            upload.clearProblem();
            setChosen(null);
          }}
        />
      ) : (
        <FileDropZone onFile={(file) => void choose(file)} />
      )}
      {wrong && (
        <FormAlert>
          <strong className='wrap-anywhere'>{wrong.name} can&apos;t be used.</strong>{' '}
          {wrong.problem}
        </FormAlert>
      )}
      {other && (
        <FormAlert>
          <strong>This file is for {other}.</strong> You chose {location.name}.{' '}
          {named && (
            <button
              type='button'
              className='font-medium underline underline-offset-4'
              onClick={() => onPick(named.id)}
            >
              Use {named.name}
            </button>
          )}
        </FormAlert>
      )}
      {upload.problem && <FormAlert>{upload.problem}</FormAlert>}
      <FileTips />
      <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
        <Link
          href={atLocation(STOCK_FILES_PATH, location.id)}
          className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
        >
          Cancel
        </Link>
        <Button
          size='lg'
          loading={sending}
          disabled={!chosen || other !== null || sending}
          onClick={() => chosen && upload.send(chosen.file, location.id)}
        >
          {sending ? 'Uploading…' : 'Check file'}
        </Button>
      </div>
    </>
  );
}
