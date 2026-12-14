-- Contacts: people outside the business (an accountant, a partner) that email can go to.
-- `on_mailing_list` ones are picked by default when emailing pay stubs. Not referenced by
-- anything else (the outbox keeps the address it sent to), so a delete is a real delete;
-- `audit_log` keeps the record of it. One contact per address, ignoring case.
CREATE TABLE contacts (
	id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	first_name text NOT NULL,
	last_name text NOT NULL,
	email text NOT NULL,
	on_mailing_list boolean NOT NULL DEFAULT false,
	locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'es')),
	created_by uuid REFERENCES users (id),
	last_edited_by uuid REFERENCES users (id),
	created_at timestamptz NOT NULL DEFAULT now(),
	updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX contacts_email_lower_unique ON contacts (lower(email));
