-- Separate number for emergency transfers. Until now the voice agent
-- transferred emergencies to owner_whatsapp, which is not always a phone
-- that rings (WhatsApp Business on a landline, a shared office cell, etc.).
-- Null = keep the old behavior (transfer to owner_whatsapp).

alter table public.businesses
  add column if not exists emergency_transfer_number text
    check (emergency_transfer_number is null or emergency_transfer_number ~ '^\+[1-9][0-9]{6,14}$');

comment on column public.businesses.emergency_transfer_number is
  'E.164 number Vapi transfers emergencies to. Null = owner_whatsapp.';
