#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::Arc;

use tauri::Manager;

mod bing;
mod download;
mod error;
mod store;
mod visual_search;

mod commands {
    pub mod images;
    pub mod search;
    pub mod store;
}

fn main() -> tauri::Result<()> {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(commands::images::DroppedImages::default())
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::DragDrop(tauri::DragDropEvent::Drop { paths, .. }) = event {
                window.state::<commands::images::DroppedImages>().grant(paths);
            }
        })
        .register_asynchronous_uri_scheme_protocol("media", |context, request, responder| {
            let store = Arc::clone(&context.app_handle().state::<Arc<store::Store>>());
            tauri::async_runtime::spawn_blocking(move || responder.respond(store.serve(&request)));
        })
        .setup(|app| {
            app.manage(store::Store::open(app.path().app_data_dir()?)?);
            app.manage(bing::Bing::new()?);
            app.manage(visual_search::VisualSearch::new()?);
            app.manage(download::ImageDownloads::new()?);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::images::download_image,
            commands::images::read_dropped_image,
            commands::images::read_image_clipboard,
            commands::search::fetch_bing,
            commands::search::search_visual,
            commands::search::upload_visual,
            commands::store::store_load,
            commands::store::store_write,
            commands::store::store_original,
            commands::store::store_preview,
        ])
        .run(tauri::generate_context!())
}
