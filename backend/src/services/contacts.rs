//! Contact queries. A contact's address is unique, ignoring case (`contacts_email_lower_unique`):
//! a clash comes back as a unique violation for the handler to turn into a 409.

use sqlx::{PgConnection, PgPool};
use uuid::Uuid;

use crate::models::contact::{Contact, CreateContact, UpdateContact};

macro_rules! columns {
	() => {
		"id, first_name, last_name, email, on_mailing_list, locale"
	};
}

pub async fn list(pool: &PgPool) -> Result<Vec<Contact>, sqlx::Error> {
	sqlx::query_as(concat!(
		"SELECT ",
		columns!(),
		" FROM contacts ORDER BY last_name, first_name"
	))
	.fetch_all(pool)
	.await
}

pub async fn create(
	conn: &mut PgConnection,
	input: &CreateContact,
	user_id: Uuid,
) -> Result<Contact, sqlx::Error> {
	sqlx::query_as(concat!(
		"INSERT INTO contacts
			(first_name, last_name, email, on_mailing_list, locale, created_by, last_edited_by)
		 VALUES ($1, $2, $3, $4, $5, $6, $6)
		 RETURNING ",
		columns!()
	))
	.bind(input.first_name.trim())
	.bind(input.last_name.trim())
	.bind(input.email.trim())
	.bind(input.on_mailing_list)
	.bind(&input.locale)
	.bind(user_id)
	.fetch_one(conn)
	.await
}

/// `None` when no contact has this id.
pub async fn update(
	conn: &mut PgConnection,
	id: Uuid,
	input: &UpdateContact,
	user_id: Uuid,
) -> Result<Option<Contact>, sqlx::Error> {
	sqlx::query_as(concat!(
		"UPDATE contacts SET
			first_name = COALESCE($2, first_name),
			last_name = COALESCE($3, last_name),
			email = COALESCE($4, email),
			on_mailing_list = COALESCE($5, on_mailing_list),
			locale = COALESCE($6, locale),
			last_edited_by = $7,
			updated_at = now()
		 WHERE id = $1
		 RETURNING ",
		columns!()
	))
	.bind(id)
	.bind(input.first_name.as_deref().map(str::trim))
	.bind(input.last_name.as_deref().map(str::trim))
	.bind(input.email.as_deref().map(str::trim))
	.bind(input.on_mailing_list)
	.bind(&input.locale)
	.bind(user_id)
	.fetch_optional(conn)
	.await
}

/// `false` when no contact has this id.
pub async fn delete(conn: &mut PgConnection, id: Uuid) -> Result<bool, sqlx::Error> {
	let result = sqlx::query("DELETE FROM contacts WHERE id = $1")
		.bind(id)
		.execute(conn)
		.await?;
	Ok(result.rows_affected() > 0)
}
