use std::time::Duration;

use reqwest::redirect::Policy;

use crate::{
    download::read_body,
    error::{Error, Result},
};

const SAME_ENERGY: &str = "https://imageapi.same.energy";
const MAX_BYTES: usize = 4 * 1024 * 1024;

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

    pub async fn same_energy(&self, id: &str, count: u16) -> Result<String> {
        self.read(self.0.get(format!("{SAME_ENERGY}/search")).query(&[("i", id), ("n", &count.to_string())])).await
    }

    async fn read(&self, request: reqwest::RequestBuilder) -> Result<String> {
        let response = request.send().await?.error_for_status()?;
        if !response.status().is_success() {
            return Err(Error::Input("visual search did not return results"));
        }
        String::from_utf8(read_body(response, MAX_BYTES).await?)
            .map_err(|_| Error::Input("invalid visual search response"))
    }
}
