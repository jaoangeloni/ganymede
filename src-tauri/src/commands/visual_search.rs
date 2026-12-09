use tauri::{
    ipc::{InvokeBody, Request},
    State,
};

use crate::{
    error::{Error, Result},
    visual_search::VisualSearch,
};

#[tauri::command]
pub async fn fetch_visual(search: State<'_, VisualSearch>, request: Request<'_>) -> Result<String> {
    let operation = request.headers().get("x-operation").and_then(|value| value.to_str().ok());
    let InvokeBody::Raw(body) = request.body() else {
        return Err(Error::Input("expected raw visual search input"));
    };
    if operation == Some("same-search") {
        if body.is_empty() || body.len() > 64 || !body.iter().all(|byte| byte.is_ascii_alphanumeric()) {
            return Err(Error::Input("invalid Same Energy image id"));
        }
        let id = std::str::from_utf8(body).map_err(|_| Error::Input("invalid Same Energy image id"))?;
        let count = request
            .headers()
            .get("x-count")
            .and_then(|value| value.to_str().ok()?.parse::<u16>().ok())
            .filter(|count| (1..=900).contains(count))
            .ok_or(Error::Input("invalid Same Energy result count"))?;
        return search.same_energy(id, count).await;
    }
    if body.len() > 1024 * 1024 || !body.starts_with(&[0xff, 0xd8, 0xff]) {
        return Err(Error::Input("expected a JPEG under 1 MiB"));
    }
    match operation {
        Some("same-upload") => search.upload(body.clone()).await,
        _ => Err(Error::Input("unknown visual search operation")),
    }
}
