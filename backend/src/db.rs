
use mongodb::{Client, Database};

pub async fn connect_db() -> Database {
    let client = Client::with_uri_str("mongodb://127.0.0.1:27017")
        .await
        .expect("Failed to connect to MongoDB");

    println!("MongoDB connected successfully");

    client.database("DocumentSearchDB")
}

