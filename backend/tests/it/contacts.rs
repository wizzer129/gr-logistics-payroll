//! /api/contacts: CRUD, the audit trail, one contact per address, and admin only.

use crate::common::{app_with_db, insert_user, login, send};
use axum::Router;
use serde_json::{Value, json};
use sqlx::PgPool;

struct Ctx {
	app: Router,
	pool: PgPool,
	cookie: String,
}

impl Ctx {
	async fn new(pool: PgPool) -> Self {
		let app = app_with_db(pool.clone()).await;
		insert_user(&pool, "admin@example.com", "admin").await;
		let cookie = login(&app, "admin@example.com").await;
		Self { app, pool, cookie }
	}

	async fn call(&self, method: &str, uri: &str, body: Option<Value>) -> (u16, Value) {
		let body = body.map(|b| b.to_string());
		let response = send(&self.app, method, uri, body.as_deref(), Some(&self.cookie)).await;
		(response.status.as_u16(), response.body)
	}

	async fn audit(&self, id: &str) -> Vec<(String, Value)> {
		sqlx::query_as::<_, (String, sqlx::types::Json<Value>)>(
			"SELECT action, diff FROM audit_log
			 WHERE entity = 'contact' AND entity_id = $1::uuid ORDER BY created_at",
		)
		.bind(id)
		.fetch_all(&self.pool)
		.await
		.unwrap()
		.into_iter()
		.map(|(action, diff)| (action, diff.0))
		.collect()
	}
}

#[sqlx::test(migrations = false)]
async fn creates_lists_updates_and_deletes_with_an_audit_row_each(pool: PgPool) {
	let ctx = Ctx::new(pool).await;

	let (status, created) = ctx
		.call(
			"POST",
			"/api/contacts",
			Some(json!({ "firstName": " Rosa ", "lastName": "Vega",
				"email": "rosa@example.com", "onMailingList": true })),
		)
		.await;
	assert_eq!(status, 201, "{created:?}");
	assert_eq!(created["firstName"], "Rosa", "trimmed");
	assert_eq!(created["onMailingList"], true);
	assert_eq!(created["locale"], "en", "the default");
	let id = created["id"].as_str().unwrap().to_owned();

	ctx.call(
		"POST",
		"/api/contacts",
		Some(json!({ "firstName": "Abel", "lastName": "Arce", "email": "abel@example.com" })),
	)
	.await;
	let (status, list) = ctx.call("GET", "/api/contacts", None).await;
	assert_eq!(status, 200);
	let names: Vec<_> = list
		.as_array()
		.unwrap()
		.iter()
		.map(|c| c["lastName"].as_str().unwrap())
		.collect();
	assert_eq!(names, ["Arce", "Vega"], "by last name");
	assert_eq!(list[0]["onMailingList"], false, "off unless asked");

	let (status, updated) = ctx
		.call(
			"PUT",
			&format!("/api/contacts/{id}"),
			Some(json!({ "onMailingList": false, "locale": "es" })),
		)
		.await;
	assert_eq!(status, 200, "{updated:?}");
	assert_eq!(updated["onMailingList"], false);
	assert_eq!(updated["locale"], "es");
	assert_eq!(
		updated["email"], "rosa@example.com",
		"omitted fields are kept"
	);

	let (status, _) = ctx
		.call("DELETE", &format!("/api/contacts/{id}"), None)
		.await;
	assert_eq!(status, 204);
	let (status, body) = ctx
		.call("DELETE", &format!("/api/contacts/{id}"), None)
		.await;
	assert_eq!(status, 404);
	assert_eq!(body["code"], "CONTACT_NOT_FOUND");

	let audit = ctx.audit(&id).await;
	let actions: Vec<_> = audit.iter().map(|(action, _)| action.as_str()).collect();
	assert_eq!(actions, ["create", "update", "delete"]);
	assert_eq!(
		audit[1].1,
		json!({ "onMailingList": false, "locale": "es" })
	);
}

#[sqlx::test(migrations = false)]
async fn one_contact_per_address_ignoring_case(pool: PgPool) {
	let ctx = Ctx::new(pool).await;
	let body = json!({ "firstName": "Rosa", "lastName": "Vega", "email": "rosa@example.com" });
	ctx.call("POST", "/api/contacts", Some(body)).await;

	let (status, body) = ctx
		.call(
			"POST",
			"/api/contacts",
			Some(json!({ "firstName": "R", "lastName": "V", "email": "ROSA@example.com" })),
		)
		.await;
	assert_eq!(status, 409);
	assert_eq!(body["code"], "CONTACT_EMAIL_TAKEN");

	let (_, other) = ctx
		.call(
			"POST",
			"/api/contacts",
			Some(json!({ "firstName": "Abel", "lastName": "Arce", "email": "abel@example.com" })),
		)
		.await;
	let (status, body) = ctx
		.call(
			"PUT",
			&format!("/api/contacts/{}", other["id"].as_str().unwrap()),
			Some(json!({ "email": "Rosa@Example.com" })),
		)
		.await;
	assert_eq!(status, 409);
	assert_eq!(body["code"], "CONTACT_EMAIL_TAKEN");
}

#[sqlx::test(migrations = false)]
async fn bad_input_is_a_400(pool: PgPool) {
	let ctx = Ctx::new(pool).await;
	for body in [
		json!({ "firstName": "Rosa", "lastName": "Vega" }),
		json!({ "firstName": "Rosa", "lastName": "Vega", "email": "not-an-email" }),
		json!({ "firstName": "", "lastName": "Vega", "email": "rosa@example.com" }),
		json!({ "firstName": "Rosa", "lastName": "Vega", "email": "rosa@example.com", "locale": "fr" }),
	] {
		let (status, response) = ctx.call("POST", "/api/contacts", Some(body.clone())).await;
		assert_eq!(status, 400, "{body}: {response:?}");
	}
}

#[sqlx::test(migrations = false)]
async fn contacts_are_admin_only(pool: PgPool) {
	let ctx = Ctx::new(pool).await;
	insert_user(&ctx.pool, "printer@example.com", "employee").await;
	let cookie = login(&ctx.app, "printer@example.com").await;
	let response = send(&ctx.app, "GET", "/api/contacts", None, Some(&cookie)).await;
	assert_eq!(response.status, 403);
}
