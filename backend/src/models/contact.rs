//! DTOs for /api/contacts: people outside the business that email can go to.

use garde::Validate;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use super::optional_locale;

#[derive(Debug, Serialize, sqlx::FromRow)]
#[serde(rename_all = "camelCase")]
pub struct Contact {
	pub id: Uuid,
	pub first_name: String,
	pub last_name: String,
	pub email: String,
	/// Picked by default when emailing pay stubs.
	pub on_mailing_list: bool,
	/// `en` or `es`: the language their emails go out in.
	pub locale: String,
}

/// `Serialize` is what gets written to `audit_log.diff`.
#[derive(Debug, Deserialize, Serialize, Validate)]
#[serde(rename_all = "camelCase")]
pub struct CreateContact {
	#[garde(length(min = 1))]
	pub first_name: String,
	#[garde(length(min = 1))]
	pub last_name: String,
	#[garde(email)]
	pub email: String,
	#[serde(default)]
	#[garde(skip)]
	pub on_mailing_list: bool,
	/// Defaults to `en`.
	#[serde(default = "default_locale")]
	#[garde(custom(crate::models::locale))]
	pub locale: String,
}

fn default_locale() -> String {
	"en".to_owned()
}

/// Partial update: an omitted field keeps its current value.
#[derive(Debug, Deserialize, Serialize, Validate)]
#[serde(rename_all = "camelCase")]
pub struct UpdateContact {
	#[serde(default, skip_serializing_if = "Option::is_none")]
	#[garde(length(min = 1))]
	pub first_name: Option<String>,
	#[serde(default, skip_serializing_if = "Option::is_none")]
	#[garde(length(min = 1))]
	pub last_name: Option<String>,
	#[serde(default, skip_serializing_if = "Option::is_none")]
	#[garde(email)]
	pub email: Option<String>,
	#[serde(default, skip_serializing_if = "Option::is_none")]
	#[garde(skip)]
	pub on_mailing_list: Option<bool>,
	#[serde(default, skip_serializing_if = "Option::is_none")]
	#[garde(custom(optional_locale))]
	pub locale: Option<String>,
}
