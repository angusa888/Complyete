import { Field, MoreDetails } from '@/components/action-form';
import type { Tables } from '@/lib/database.types';

// Used by New client and Edit client. New folds the rarely used fields away; Edit shows them all.
export function ClientFields({ client }: { client?: Tables<'clients'> }) {
  const more = (
    <>
      <Field name="billing_address" label="Billing address" type="textarea" defaultValue={client?.billing_address ?? ''} />
      <Field name="office_client_number" label="Client number" defaultValue={client?.office_client_number ?? ''} />
      <Field name="referral_source" label="How they found us" defaultValue={client?.referral_source ?? ''} />
      <Field name="contact_notes" label="Notes" type="textarea" defaultValue={client?.contact_notes ?? ''} />
    </>
  );
  return (
    <>
      <Field name="name" label="Name" required wide defaultValue={client?.name} />
      <Field name="company" label="Company" wide defaultValue={client?.company ?? ''} />
      <Field name="phone" label="Phone" type="tel" defaultValue={client?.phone ?? ''} />
      <Field name="cell_phone" label="Cell phone" type="tel" defaultValue={client?.cell_phone ?? ''} />
      <Field name="email" label="Email" type="email" wide defaultValue={client?.email ?? ''} />
      {client ? more : <MoreDetails summary="Billing address, client number, how they found us, notes">{more}</MoreDetails>}
    </>
  );
}
