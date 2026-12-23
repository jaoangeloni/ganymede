use std::{
    collections::HashSet,
    fs,
    io::Cursor,
    path::{Path, PathBuf},
    sync::{mpsc, Arc, Mutex, MutexGuard, PoisonError},
    time::Duration,
};

use image::{imageops::FilterType, DynamicImage, ImageFormat, ImageReader, RgbaImage};
use percent_encoding::percent_decode_str;
use rusqlite::{params, Connection, OptionalExtension};
use tauri::http::{header, Request, Response, StatusCode};

use crate::{
    download::read_body,
    error::{Error, Result},
};

const THUMB_SIDE: u32 = 256;
const PREVIEW_SIDE: u32 = 640;
const MAX_IMAGE_BYTES: usize = 12 * 1024 * 1024;
const THUMBNAIL_VERSION: u32 = 1;

const SCHEMA: &str = "
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
CREATE TABLE IF NOT EXISTS items (kind TEXT NOT NULL, scope TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (kind, scope, id));
CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, thumb BLOB, preview BLOB);
";

pub type Row = (String, String, String, String);
pub type Key = (String, String, String);

pub struct Store {
    db: Mutex<Connection>,
    originals: PathBuf,
    jobs: mpsc::Sender<String>,
}

fn file_name(id: &str) -> String {
    id.chars().map(|c| if c.is_ascii_alphanumeric() || c == '-' { c } else { '_' }).collect()
}

fn map_colors(image: &mut RgbaImage, map: fn(u32, u32) -> u32) {
    for pixel in image.pixels_mut() {
        let [colors @ .., alpha] = &mut pixel.0;
        for color in colors {
            *color = map(u32::from(*color), u32::from(*alpha)).min(255) as u8;
        }
    }
}

fn shrink_transparent(mut image: RgbaImage, side: u32) -> RgbaImage {
    map_colors(&mut image, |color, alpha| color * alpha / 255);
    let mut small = DynamicImage::from(image).resize(side, side, FilterType::Triangle).into_rgba8();
    map_colors(&mut small, |color, alpha| color * 255 / alpha.max(1));
    small
}

fn thumbnail(image: &DynamicImage, side: u32) -> Option<Vec<u8>> {
    let fits = image.width().max(image.height()) <= side;
    let transparent = image
        .color()
        .has_alpha()
        .then(|| image.to_rgba8())
        .filter(|pixels| pixels.pixels().any(|pixel| pixel.0[3] < 255));

    let mut bytes = Cursor::new(Vec::new());
    if let Some(pixels) = transparent {
        let small = if fits { pixels } else { shrink_transparent(pixels, side) };
        small.write_to(&mut bytes, ImageFormat::WebP).ok()?;
    } else {
        let small = if fits { image.clone() } else { image.resize(side, side, FilterType::Triangle) };
        small.to_rgb8().write_to(&mut bytes, ImageFormat::Jpeg).ok()?;
    }
    Some(bytes.into_inner())
}

fn may_be_transparent(path: &Path) -> bool {
    ImageReader::open(path)
        .and_then(ImageReader::with_guessed_format)
        .is_ok_and(|image| image.format().is_some_and(|format| format != ImageFormat::Jpeg))
}

impl Store {
    pub fn open(dir: PathBuf) -> Result<Arc<Self>> {
        let originals = dir.join("originals");
        fs::create_dir_all(&originals)?;
        let db = Connection::open(dir.join("ganymede.db"))?;
        db.execute_batch(SCHEMA)?;

        let client = reqwest::Client::builder().timeout(Duration::from_secs(8)).https_only(true).build()?;
        let (jobs, queue) = mpsc::channel();
        let store = Arc::new(Self { db: Mutex::new(db), originals, jobs });

        for id in store.sweep()? {
            let _ = store.jobs.send(id);
        }
        let worker = Arc::clone(&store);
        std::thread::spawn(move || worker.work(queue, &client));
        Ok(store)
    }

    fn db(&self) -> MutexGuard<'_, Connection> {
        self.db.lock().unwrap_or_else(PoisonError::into_inner)
    }

    pub fn rows(&self) -> Result<Vec<Row>> {
        let db = self.db();
        let mut query = db.prepare("SELECT kind, scope, id, data FROM items")?;
        let rows = query.query_map([], |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?)))?;
        Ok(rows.collect::<rusqlite::Result<_>>()?)
    }

    pub fn write(&self, upsert: &[Row], remove: &[Key]) -> Result<()> {
        let fresh: Vec<String> = {
            let mut db = self.db();
            let tx = db.transaction()?;
            {
                let mut put = tx.prepare_cached(
                    "INSERT INTO items (kind, scope, id, data) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (kind, scope, id) DO UPDATE SET data = excluded.data",
                )?;
                for (kind, scope, id, data) in upsert {
                    put.execute(params![kind, scope, id, data])?;
                }

                let mut delete = tx.prepare_cached("DELETE FROM items WHERE kind = ?1 AND scope = ?2 AND id = ?3")?;
                for (kind, scope, id) in remove {
                    delete.execute(params![kind, scope, id])?;
                }
            }
            tx.commit()?;

            let mut known = db.prepare_cached("SELECT EXISTS (SELECT 1 FROM media WHERE id = ?1)")?;
            upsert
                .iter()
                .filter(|(kind, ..)| kind == "ref")
                .filter(|(_, _, id, _)| !known.query_row([id], |row| row.get::<_, bool>(0)).unwrap_or(true))
                .map(|(_, _, id, _)| id.clone())
                .collect()
        };
        for id in fresh {
            let _ = self.jobs.send(id);
        }
        Ok(())
    }

    pub fn save_original(&self, id: &str, bytes: &[u8]) -> Result<()> {
        if bytes.len() > 64 * 1024 * 1024 {
            return Err(Error::Input("image is larger than 64 MiB"));
        }
        let image = image::load_from_memory(bytes)?;
        fs::write(self.originals.join(file_name(id)), bytes)?;
        self.db().execute(
            "INSERT INTO media (id, thumb, preview) VALUES (?1, ?2, ?3) ON CONFLICT (id) DO UPDATE SET thumb = excluded.thumb, preview = excluded.preview",
            params![id, thumbnail(&image, THUMB_SIDE), thumbnail(&image, PREVIEW_SIDE)],
        )?;
        Ok(())
    }

    fn sweep(&self) -> rusqlite::Result<Vec<String>> {
        let db = self.db();
        let refs: HashSet<String> = db
            .prepare("SELECT id FROM items WHERE kind = 'ref'")?
            .query_map([], |row| row.get(0))?
            .collect::<rusqlite::Result<_>>()?;
        db.execute("DELETE FROM media WHERE id NOT IN (SELECT id FROM items WHERE kind = 'ref')", [])?;
        let files: HashSet<String> =
            refs.iter().filter(|id| id.starts_with("local:")).map(|id| file_name(id)).collect();
        for entry in fs::read_dir(&self.originals).into_iter().flatten().flatten() {
            if !files.contains(entry.file_name().to_string_lossy().as_ref()) {
                let _ = fs::remove_file(entry.path());
            }
        }
        if db.query_row("PRAGMA user_version", [], |row| row.get::<_, u32>(0))? < THUMBNAIL_VERSION {
            self.drop_opaque_thumbnails(&db, &refs)?;
            db.pragma_update(None, "user_version", THUMBNAIL_VERSION)?;
        }
        let mut missing = db.prepare(
            "SELECT id FROM items WHERE kind = 'ref' AND id NOT IN (SELECT id FROM media WHERE thumb IS NOT NULL)",
        )?;
        let rows = missing.query_map([], |row| row.get(0))?;
        rows.collect()
    }

    fn drop_opaque_thumbnails(&self, db: &Connection, refs: &HashSet<String>) -> rusqlite::Result<()> {
        for id in refs.iter().filter(|id| id.starts_with("local:")) {
            if may_be_transparent(&self.originals.join(file_name(id))) {
                db.execute("DELETE FROM media WHERE id = ?1", [id])?;
            }
        }
        Ok(())
    }

    fn work(&self, queue: mpsc::Receiver<String>, client: &reqwest::Client) {
        for id in queue {
            if let Err(error) = self.cache_thumbnail(&id, client) {
                eprintln!("[store] thumbnail: {error}");
            }
        }
    }

    fn source_of(&self, id: &str) -> rusqlite::Result<Option<String>> {
        let data: Option<String> = self
            .db()
            .query_row("SELECT data FROM items WHERE kind = 'ref' AND id = ?1", [id], |row| row.get(0))
            .optional()?;
        Ok(data.and_then(|data| {
            serde_json::from_str::<serde_json::Value>(&data).ok()?["thumbUrl"].as_str().map(String::from)
        }))
    }

    fn cache_thumbnail(&self, id: &str, client: &reqwest::Client) -> Result<()> {
        let bytes = if id.starts_with("local:") {
            fs::read(self.originals.join(file_name(id))).ok()
        } else {
            let Some(url) = self.source_of(id)?.filter(|url| url.starts_with("https://")) else {
                return Ok(());
            };
            tauri::async_runtime::block_on(download(client, &url)).ok()
        };
        let Some(bytes) = bytes else { return Ok(()) };
        let image = image::load_from_memory(&bytes)?;
        let db = self.db();
        db.execute(
            "INSERT OR IGNORE INTO media (id, thumb, preview)
             SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM items WHERE kind = 'ref' AND id = ?1)",
            params![
                id,
                thumbnail(&image, THUMB_SIDE),
                id.starts_with("local:").then(|| thumbnail(&image, PREVIEW_SIDE)).flatten()
            ],
        )?;
        Ok(())
    }

    pub fn cached_image(&self, id: &str, preview: bool) -> Option<Vec<u8>> {
        let column = if preview { "COALESCE(preview, thumb)" } else { "thumb" };
        self.db()
            .query_row(&format!("SELECT {column} FROM media WHERE id = ?1"), [id], |row| row.get(0))
            .optional()
            .ok()
            .flatten()
            .flatten()
    }

    pub fn serve(&self, request: &Request<Vec<u8>>) -> Response<Vec<u8>> {
        let path = percent_decode_str(request.uri().path().trim_start_matches('/')).decode_utf8_lossy();
        let (kind, id) = path.split_once('/').unwrap_or_default();
        let bytes: Option<Vec<u8>> = match kind {
            "original" => fs::read(self.originals.join(file_name(id))).ok(),
            "thumb" | "preview" => self.cached_image(id, kind == "preview"),
            _ => None,
        };
        let builder = Response::builder().header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*");
        match bytes {
            Some(bytes) => {
                let mime = image::guess_format(&bytes)
                    .map(|format| format.to_mime_type())
                    .unwrap_or("application/octet-stream");
                builder.header(header::CONTENT_TYPE, mime).body(bytes)
            }
            None => builder.status(StatusCode::NOT_FOUND).header(header::CACHE_CONTROL, "no-store").body(Vec::new()),
        }
        .unwrap_or_default()
    }
}

async fn download(client: &reqwest::Client, url: &str) -> Result<Vec<u8>> {
    read_body(client.get(url).send().await?.error_for_status()?, MAX_IMAGE_BYTES).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_items_and_sweeps_what_nothing_refers_to() {
        let dir = std::env::temp_dir().join(format!("ganymede-test-{}", std::process::id()));
        let mut png = Cursor::new(Vec::new());
        DynamicImage::new_rgb8(4, 4).write_to(&mut png, ImageFormat::Png).unwrap();
        let row = |id: &str| -> Row { ("ref".into(), String::new(), id.into(), "{}".into()) };

        let store = Store::open(dir.clone()).unwrap();
        for id in ["local:kept", "local:gone"] {
            store.save_original(id, png.get_ref()).unwrap();
        }
        store.write(&[row("local:kept"), row("local:gone")], &[]).unwrap();
        store.write(&[], &[("ref".into(), String::new(), "local:gone".into())]).unwrap();

        let reopened = Store::open(dir.clone()).unwrap();
        assert_eq!(reopened.rows().unwrap(), [row("local:kept")]);
        assert!(reopened.cached_image("local:kept", true).is_some());
        assert!(reopened.cached_image("local:gone", true).is_none());
        let status = |path: &str| reopened.serve(&Request::get(path).body(Vec::new()).unwrap()).status();
        assert_eq!(status("media://localhost/original/local%3Akept"), StatusCode::OK);
        assert_eq!(status("media://localhost/original/local%3Agone"), StatusCode::NOT_FOUND);

        let _ = fs::remove_dir_all(dir);
    }

    #[test]
    fn keeps_transparency_and_replaces_the_thumbnails_that_lost_it() {
        let dir = std::env::temp_dir().join(format!("ganymede-alpha-{}", std::process::id()));
        let encode = |image: DynamicImage, format| {
            let mut bytes = Cursor::new(Vec::new());
            image.write_to(&mut bytes, format).unwrap();
            bytes.into_inner()
        };
        let half_red =
            RgbaImage::from_fn(900, 900, |x, _| image::Rgba([255, 0, 0, 255].map(|v| if x < 450 { 0 } else { v })));
        let solid = DynamicImage::new_rgb8(900, 900);

        let store = Store::open(dir.clone()).unwrap();
        for (id, bytes) in [
            ("local:clear", encode(half_red.clone().into(), ImageFormat::Png)),
            ("local:moving", encode(half_red.into(), ImageFormat::Gif)),
            ("local:photo", encode(solid, ImageFormat::Jpeg)),
        ] {
            store.save_original(id, &bytes).unwrap();
            store.write(&[("ref".into(), String::new(), id.into(), "{}".into())], &[]).unwrap();
        }

        for id in ["local:clear", "local:moving"] {
            let small = image::load_from_memory(&store.cached_image(id, true).unwrap()).unwrap().to_rgba8();
            assert_eq!((small.width(), small.get_pixel(10, 10).0[3]), (PREVIEW_SIDE, 0));
            assert!(small.pixels().all(|pixel| pixel.0[3] < 8 || pixel.0[0] > 240), "{id} has a dark fringe");
        }
        let kind = |id: &str| image::guess_format(&store.cached_image(id, true).unwrap()).unwrap();
        assert_eq!(kind("local:photo"), ImageFormat::Jpeg);
        let original =
            store.serve(&Request::get("media://localhost/original/local%3Amoving").body(Vec::new()).unwrap());
        assert_eq!(original.headers()[header::CONTENT_TYPE], "image/gif");

        store.db().pragma_update(None, "user_version", 0).unwrap();
        fs::remove_file(dir.join("originals").join(file_name("local:moving"))).unwrap();
        assert_eq!(store.sweep().unwrap(), ["local:clear"]);
        assert!(store.cached_image("local:moving", true).is_some());

        drop(store);
        let _ = fs::remove_dir_all(dir);
    }
}
