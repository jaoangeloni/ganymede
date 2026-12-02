use std::time::Duration;

use reqwest::{header::ACCEPT_LANGUAGE, redirect::Policy};

use crate::error::{Error, Result};

const RESULTS: &str = "https://www.bing.com/images/async?";

pub struct Bing(reqwest::Client);

impl Bing {
    pub fn new() -> Result<Self> {
        let client = reqwest::Client::builder()
            .user_agent(concat!("Ganymede/", env!("CARGO_PKG_VERSION")))
            .timeout(Duration::from_secs(8))
            .redirect(Policy::none())
            .build()?;
        Ok(Self(client))
    }

    pub async fn results(&self, url: &str) -> Result<String> {
        if !url.starts_with(RESULTS) || url.len() > 8192 {
            return Err(Error::Input("only the Bing Images results page is allowed"));
        }

        let response = self.0.get(url).header(ACCEPT_LANGUAGE, "en-US,en;q=0.9").send().await?;
        if !response.status().is_success() {
            return Err(Error::Input("Bing Images did not return results"));
        }
        Ok(response.text().await?)
    }
}
