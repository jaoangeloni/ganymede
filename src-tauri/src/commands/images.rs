use std::{
    collections::HashSet,
    fs::File,
    io::Read,
    path::PathBuf,
    sync::{Mutex, PoisonError},
};

use image::{codecs::png::PngEncoder, ExtendedColorType, ImageEncoder};
use tauri::{ipc::Response, State};

use crate::{
    download::{allows_url, ImageDownloads},
    error::{Error, Result},
};

#[derive(Default)]
pub struct DroppedImages(Mutex<HashSet<PathBuf>>);

impl DroppedImages {
    pub fn grant(&self, paths: &[PathBuf]) {
        *self.0.lock().unwrap_or_else(PoisonError::into_inner) =
            paths.iter().filter(|path| path.is_absolute() && path.is_file()).cloned().collect();
    }
}

#[tauri::command]
pub async fn read_dropped_image(dropped: State<'_, DroppedImages>, path: PathBuf) -> Result<Response> {
    if !dropped.0.lock().unwrap_or_else(PoisonError::into_inner).remove(&path) {
        return Err(Error::Input("expected a file from the current drop"));
    }

    tauri::async_runtime::spawn_blocking(move || {
        const LIMIT: u64 = 64 * 1024 * 1024;

        let file = File::open(path)?;
        let metadata = file.metadata()?;
        if !metadata.is_file() || metadata.len() > LIMIT {
            return Err(Error::Input("expected an image file under 64 MiB"));
        }

        let mut bytes = Vec::new();
        file.take(LIMIT + 1).read_to_end(&mut bytes)?;
        if bytes.len() as u64 > LIMIT {
            return Err(Error::Input("image is larger than 64 MiB"));
        }
        Ok(Response::new(bytes))
    })
    .await?
}

#[tauri::command]
pub async fn download_image(downloads: State<'_, ImageDownloads>, url: String) -> Result<Response> {
    if url.len() > 16_384 {
        return Err(Error::Input("expected a public HTTPS image link"));
    }
    let url =
        reqwest::Url::parse(&url).ok().filter(allows_url).ok_or(Error::Input("expected a public HTTPS image link"))?;

    Ok(Response::new(downloads.get(url).await?))
}

#[tauri::command]
pub async fn read_image_clipboard() -> Result<Response> {
    tauri::async_runtime::spawn_blocking(|| {
        let Ok(mut clipboard) = arboard::Clipboard::new() else {
            return Ok(Response::new("null".to_owned()));
        };
        if let Ok(image) = clipboard.get_image() {
            if image.bytes.len() > 128 * 1024 * 1024 {
                return Err(Error::Input("clipboard image is too large"));
            }
            let dimensions = u32::try_from(image.width).ok().zip(u32::try_from(image.height).ok());
            let Some((width, height)) = dimensions else {
                return Err(Error::Input("clipboard image dimensions are invalid"));
            };
            let mut png = Vec::new();
            PngEncoder::new(&mut png).write_image(&image.bytes, width, height, ExtendedColorType::Rgba8)?;
            return Ok(Response::new(png));
        }
        let text = clipboard.get_text().ok().filter(|value| value.len() <= 64 * 1024);
        Ok(Response::new(serde_json::json!(text).to_string()))
    })
    .await?
}
