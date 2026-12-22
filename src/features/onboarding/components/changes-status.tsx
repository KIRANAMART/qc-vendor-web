'use client';

import { Button } from '@kiranamart/ui-web';
import { FormAlert } from '@/features/auth/components/form-alert';
import { ITEMS } from '../config/details';
import { DOCUMENTS, documentOf } from '../config/documents';
import { useRequestedChanges } from '../hooks/use-requested-changes';
import { isNewFile } from '../lib/changes';
import type { DocumentType, OwnApplication } from '../types';
import { ChangeCard } from './change-card';
import { FileSlot } from './file-slot';
import { RegistrationFrame } from './registration-frame';
import { SessionHeader } from './session-header';
import { StatusHeading } from './status-heading';

const things = (n: number) => `${n} ${n === 1 ? 'thing' : 'things'}`;

/** Changes requested: only the asked items can be edited, right here, and then sent again. */
export function ChangesStatus({ application }: { application: OwnApplication }) {
  const changes = useRequestedChanges(application);
  const { cards, left, uploads, busy, sending } = changes;

  function fileSlot(type: DocumentType) {
    const file = application.files.find((f) => f.type === type);
    return (
      <FileSlot
        name={DOCUMENTS[type].inText}
        file={file}
        upload={uploads.states[type]}
        missing={changes.showOpen && !file && !uploads.states[type]}
        asked={file && (isNewFile(application, file) ? 'new' : 'old')}
        disabled={busy}
        onSend={(chosen) => {
          changes.changed();
          uploads.send(type, chosen);
        }}
        onCancel={() => uploads.cancel(type)}
        onDismiss={() => uploads.dismiss(type)}
      />
    );
  }

  return (
    <RegistrationFrame
      header={
        <SessionHeader
          phone={application.owner.owner_phone}
          exitLabel='Save and exit'
          disabled={busy || uploads.busy}
          onExit={() => void changes.saveAndExit()}
        />
      }
    >
      <StatusHeading application={application} title={`Please fix ${things(cards.length)}`}>
        Everything else is fine and stays as it is.
      </StatusHeading>
      <form
        ref={changes.container}
        noValidate
        className='flex flex-col gap-5'
        onChange={changes.changed}
        onSubmit={(e) => {
          e.preventDefault();
          void changes.sendAgain();
        }}
      >
        <fieldset disabled={busy} className='flex min-w-0 flex-col gap-5'>
          {cards.map((card) => {
            const type = documentOf(card.item);
            return (
              <ChangeCard
                key={card.item}
                change={card}
                ready={card.ready}
                showOpen={changes.showOpen}
                fields={ITEMS[card.item].details.map(changes.form.field)}
                slot={type && fileSlot(type)}
              />
            );
          })}
        </fieldset>
        {changes.failure && <FormAlert>{changes.failure}</FormAlert>}
        <div className='flex flex-col gap-3 border-t pt-4 md:flex-row md:items-center md:justify-between'>
          <p role='status' className='text-muted-foreground text-sm'>
            {left > 0 ? `${left} left to fix` : 'All fixed. Check once, then send.'}
          </p>
          <Button
            type='submit'
            size='lg'
            className='h-11 px-5'
            loading={sending}
            disabled={busy || uploads.busy}
          >
            {sending ? 'Sending…' : uploads.busy ? 'Wait for the upload' : 'Send again'}
          </Button>
        </div>
      </form>
    </RegistrationFrame>
  );
}
