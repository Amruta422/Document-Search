
mod db;
mod models;
mod upload;

use axum::{
    extract::{Query, State},
    routing::get,
    Json,
    Router,
};
use mongodb::{bson::{doc, Document}, Database};
use serde::Deserialize;
use futures_util::TryStreamExt;
use tower_http::cors::CorsLayer;

#[derive(Clone)]
struct AppState {
    database: Database,
}

#[derive(Deserialize)]
struct SearchQuery {
    name: String,
}

// API to get all documents
async fn get_documents(
    State(state): State<AppState>,
) -> Json<Vec<Document>> {
    let collection = state.database.collection::<Document>("documents");

    let cursor = collection
        .find(doc! {})
        .await
        .expect("Failed to fetch documents");

    let documents: Vec<Document> = cursor
        .try_collect()
        .await
        .expect("Failed to read documents");

    Json(documents)
}

// API to search documents by filename
async fn search_documents(
    State(state): State<AppState>,
    Query(query): Query<SearchQuery>,
) -> Json<Vec<Document>> {
    let collection = state.database.collection::<Document>("documents");

    let cursor = collection
        .find(doc! {
            "filename": {
                "$regex": query.name,
                "$options": "i"
            }
        })
        .await
        .expect("Search failed");

    let documents: Vec<Document> = cursor
        .try_collect()
        .await
        .expect("Failed to read search results");

    Json(documents)
}

#[tokio::main]
async fn main() {
    let database = db::connect_db().await;

    let state = AppState { database };

    let app = Router::new()
        .route("/api/documents", get(get_documents))
        .route("/api/documents/search", get(search_documents))
        .with_state(state)
        .layer(CorsLayer::permissive());

    let listener = tokio::net::TcpListener::bind("127.0.0.1:8000")
        .await
        .unwrap();

    println!("Server running at http://localhost:8000");

    axum::serve(listener, app).await.unwrap();
}
