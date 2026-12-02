use tauri::State;

use crate::{bing::Bing, error::Result};

#[tauri::command]
pub async fn fetch_bing(bing: State<'_, Bing>, url: String) -> Result<String> {
    bing.results(&url).await
}
