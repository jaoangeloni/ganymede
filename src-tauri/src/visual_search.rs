use std::time::Duration;

use reqwest::{multipart, redirect::Policy};

use crate::error::{Error, Result};

const SAME_ENERGY: &str = "https://imageapi.same.energy";
const SEMANTIC_ART: &str = "https://semantic-art-search.com/api/search/image/?limit=20";

pub struct VisualSearch(reqwest::Client);

impl VisualSearch {
    pub fn new() -> Result<Self> {
        Ok(Self(
            reqwest::Client::builder()
                .user_agent(concat!("Ganymede/", env!("CARGO_PKG_VERSION")))
                .timeout(Duration::from_secs(10))
                .redirect(Policy::none())
                .build()?,
        ))
    }

    pub async fn upload(&self, image: Vec<u8>) -> Result<String> {
        let length = image.len();
        self.read(self.0.put(format!("{SAME_ENERGY}/upload")).query(&[("length", length)]).body(image)).await
    }

    pub async fn same_energy(&self, id: &str) -> Result<String> {
        self.read(self.0.get(format!("{SAME_ENERGY}/search")).query(&[("i", id), ("n", "20")])).await
    }

    pub async fn semantic_art(&self, image: Vec<u8>) -> Result<String> {
        let part = multipart::Part::bytes(image).file_name("reference.jpg").mime_str("image/jpeg")?;
        self.read(self.0.post(SEMANTIC_ART).multipart(multipart::Form::new().part("image", part))).await
    }

    async fn read(&self, request: reqwest::RequestBuilder) -> Result<String> {
        let mut response = request.send().await?.error_for_status()?;
        if !response.status().is_success() {
            return Err(Error::Input("visual search did not return results"));
        }
        let mut body = Vec::new();
        while let Some(chunk) = response.chunk().await? {
            if chunk.len() > 1024 * 1024 - body.len() {
                return Err(Error::Input("visual search response is too large"));
            }
            body.extend_from_slice(&chunk);
        }
        String::from_utf8(body).map_err(|_| Error::Input("invalid visual search response"))
    }
}
