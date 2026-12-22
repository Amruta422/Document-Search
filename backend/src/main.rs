
mod db;

use axum::{
    extract::{Multipart, Query, State},
    http::StatusCode,
    routing::{get, post},
    Json,
    Router,
};

use mongodb::{
    bson::{doc, Document},
    Database,
};

use futures_util::{io::AsyncWriteExt, TryStreamExt};
use serde::Deserialize;
use serde_json::json;
use tower_http::cors::CorsLayer;

#[derive(Clone)]
struct AppState {
    database: Database,
}

#[derive(Deserialize)]
struct SearchQuery {
    name: String,
}

// GET: Fetch all documents
async fn get_documents(
    State(state): State<AppState>,
) -> Result<Json<Vec<Document>>, (StatusCode, String)> {

    let collection =
        state.database.collection::<Document>("documents");

    let cursor = collection
        .find(doc! {})
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let documents = cursor
        .try_collect::<Vec<Document>>()
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(documents))
}

// GET: Search documents by filename
async fn search_documents(
    State(state): State<AppState>,
    Query(query): Query<SearchQuery>,
) -> Result<Json<Vec<Document>>, (StatusCode, String)> {

    let collection =
        state.database.collection::<Document>("documents");

    let cursor = collection
        .find(doc! {
            "filename": {
                "$regex": query.name,
                "$options": "i"
            }
        })
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let documents = cursor
        .try_collect::<Vec<Document>>()
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(documents))
}

// POST: Upload documents to MongoDB
async fn upload_documents(
    State(state): State<AppState>,
    mut multipart: Multipart,
) -> Result<Json<serde_json::Value>, (StatusCode, String)> {

    let bucket = state.database.gridfs_bucket(None);

    let collection =
        state.database.collection::<Document>("documents");

    let mut uploaded_files: Vec<String> = Vec::new();

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?
    {
        if field.name() != Some("files") {
            continue;
        }

        let filename = field
            .file_name()
            .unwrap_or("unnamed_file")
            .to_string();

        let content_type = field
            .content_type()
            .unwrap_or("application/octet-stream")
            .to_string();

        let file_bytes = field
            .bytes()
            .await
            .map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?;

        if file_bytes.is_empty() {
            continue;
        }

        // Save actual file content in GridFS
        let mut upload_stream =
            bucket.open_upload_stream(&filename).await
                .map_err(|e| (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    e.to_string()
                ))?;

        upload_stream
            .write_all(&file_bytes)
            .await
            .map_err(|e| (
                StatusCode::INTERNAL_SERVER_ERROR,
                e.to_string()
            ))?;

        let file_id = upload_stream.id().clone();

        upload_stream
            .close()
            .await
            .map_err(|e| (
                StatusCode::INTERNAL_SERVER_ERROR,
                e.to_string()
            ))?;

        // Save document information in documents collection
        collection
            .insert_one(doc! {
                "filename": &filename,
                "content_type": &content_type,
                "file_id": file_id,
            })
            .await
            .map_err(|e| (
                StatusCode::INTERNAL_SERVER_ERROR,
                e.to_string()
            ))?;

        println!("Uploaded: {}", filename);

        uploaded_files.push(filename);
    }

    if uploaded_files.is_empty() {
        return Err((
            StatusCode::BAD_REQUEST,
            "No files were uploaded".to_string(),
        ));
    }

    Ok(Json(json!({
        "message": "Documents uploaded successfully",
        "uploaded_files": uploaded_files
    })))
}

#[tokio::main]
async fn main() {

    let database = db::connect_db().await;

    let state = AppState { database };

    let app = Router::new()
        .route("/api/documents", get(get_documents))
        .route("/api/documents/search", get(search_documents))
        .route("/api/documents/upload", post(upload_documents))
        .with_state(state)
        .layer(CorsLayer::permissive());

    let listener = tokio::net::TcpListener::bind("127.0.0.1:8000")
        .await
        .expect("Failed to start server");

    println!("Server running at http://localhost:8000");

    axum::serve(listener, app)
        .await
        .expect("Server error");
}
