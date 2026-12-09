use tauri::{
    ipc::{InvokeBody, Request},
    State,
};

use crate::{
    bing::Bing,
    error::{Error, Result},
    visual_search::VisualSearch,
};

#[tauri::command]
pub async fn fetch_bing(bing: State<'_, Bing>, url: String) -> Result<String> {
    bing.results(&url).await
}

#[tauri::command]
pub async fn search_visual(search: State<'_, VisualSearch>, id: String, count: u16) -> Result<String> {
    if id.is_empty() || id.len() > 64 || !id.bytes().all(|byte| byte.is_ascii_alphanumeric()) {
        return Err(Error::Input("invalid Same Energy image id"));
    }
    if !(1..=900).contains(&count) {
        return Err(Error::Input("invalid Same Energy result count"));
    }

    search.same_energy(&id, count).await
}

#[tauri::command]
pub async fn upload_visual(search: State<'_, VisualSearch>, request: Request<'_>) -> Result<String> {
    let InvokeBody::Raw(body) = request.body() else {
        return Err(Error::Input("expected raw visual search input"));
    };
    if body.len() > 1024 * 1024 || !body.starts_with(&[0xff, 0xd8, 0xff]) {
        return Err(Error::Input("expected a JPEG under 1 MiB"));
    }

    search.upload(body.clone()).await
}
