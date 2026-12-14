//! /api/contacts — admin only. Every write records an audit row in the same transaction.

use axum::{Json, extract::State, http::StatusCode};
use serde_json::json;

use crate::{
	auth::{AuthUser, Role},
	error::{AppError, AppResult, ErrorCode},
	extract::{IdPath, ValidatedJson},
	models::contact::{Contact, CreateContact, UpdateContact},
	services::{
		audit::{AuditAction, AuditEntry, record_audit},
		contacts,
	},
	state::AppState,
};

const ENTITY: &str = "contact";

fn not_found() -> AppError {
	AppError::NotFound(ErrorCode::ContactNotFound, "Contact not found".into())
}

fn email_taken(error: sqlx::Error) -> AppError {
	AppError::conflict_if_unique(
		error,
		ErrorCode::ContactEmailTaken,
		"A contact with this email already exists",
	)
}

pub async fn list(user: AuthUser, State(state): State<AppState>) -> AppResult<Json<Vec<Contact>>> {
	user.require_role(&[Role::Admin])?;
	Ok(Json(contacts::list(&state.pool).await?))
}

pub async fn create(
	user: AuthUser,
	State(state): State<AppState>,
	ValidatedJson(body): ValidatedJson<CreateContact>,
) -> AppResult<(StatusCode, Json<Contact>)> {
	user.require_role(&[Role::Admin])?;

	let mut tx = state.pool.begin().await?;
	let contact = contacts::create(&mut tx, &body, user.id)
		.await
		.map_err(email_taken)?;
	record_audit(
		&mut tx,
		AuditEntry {
			entity: ENTITY,
			entity_id: contact.id,
			action: AuditAction::Create,
			changed_by: user.id,
			diff: serde_json::to_value(&body).map_err(anyhow::Error::from)?,
		},
	)
	.await?;
	tx.commit().await?;

	Ok((StatusCode::CREATED, Json(contact)))
}

pub async fn update(
	user: AuthUser,
	State(state): State<AppState>,
	IdPath(id): IdPath,
	ValidatedJson(body): ValidatedJson<UpdateContact>,
) -> AppResult<Json<Contact>> {
	user.require_role(&[Role::Admin])?;

	let mut tx = state.pool.begin().await?;
	let contact = contacts::update(&mut tx, id, &body, user.id)
		.await
		.map_err(email_taken)?
		.ok_or_else(not_found)?;
	record_audit(
		&mut tx,
		AuditEntry {
			entity: ENTITY,
			entity_id: id,
			action: AuditAction::Update,
			changed_by: user.id,
			diff: serde_json::to_value(&body).map_err(anyhow::Error::from)?,
		},
	)
	.await?;
	tx.commit().await?;

	Ok(Json(contact))
}

/// A real delete: nothing references a contact.
pub async fn delete(
	user: AuthUser,
	State(state): State<AppState>,
	IdPath(id): IdPath,
) -> AppResult<StatusCode> {
	user.require_role(&[Role::Admin])?;

	let mut tx = state.pool.begin().await?;
	if !contacts::delete(&mut tx, id).await? {
		return Err(not_found());
	}
	record_audit(
		&mut tx,
		AuditEntry {
			entity: ENTITY,
			entity_id: id,
			action: AuditAction::Delete,
			changed_by: user.id,
			diff: json!({}),
		},
	)
	.await?;
	tx.commit().await?;

	Ok(StatusCode::NO_CONTENT)
}
