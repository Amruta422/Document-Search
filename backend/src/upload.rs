
use mongodb::{Database, bson::doc};
use futures_util::io::AsyncWriteExt;
use std::fs;

pub async fn upload_folder(database: Database) -> Result<(), Box<dyn std::error::Error>> {

    let bucket = database.gridfs_bucket(None);

    let folder_path = "../documents";

    let collection = database.collection::<mongodb::bson::Document>("documents");

    for entry in fs::read_dir(folder_path)? {

        let entry = entry?;
        let path = entry.path();

        if !path.is_file() {
            continue;
        }

        let filename = path
            .file_name()
            .unwrap()
            .to_string_lossy()
            .to_string();

        let extension = path
            .extension()
            .and_then(|ext| ext.to_str())
            .unwrap_or("");

        let content_type = match extension.to_lowercase().as_str() {
            "pdf" => "application/pdf",
            "docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "txt" => "text/plain",
            "csv" => "text/csv",
            "png" => "image/png",
            _ => "application/octet-stream",
        };

        let file_bytes = fs::read(&path)?;

        let mut upload_stream = bucket
            .open_upload_stream(&filename)
            .await?;

        upload_stream.write_all(&file_bytes).await?;

        let file_id = upload_stream.id().clone();

        upload_stream.close().await?;

        collection.insert_one(doc! {
            "filename": &filename,
            "content_type": content_type,
            "file_id": file_id,
        }).await?;

        println!("Uploaded: {}", filename);
    }

    Ok(())
}
