use std::{
    io,
    net::{IpAddr, ToSocketAddrs},
    time::Duration,
};

use reqwest::{
    dns::{Addrs, Name, Resolve, Resolving},
    redirect::Policy,
    Client, Response, Url,
};

use crate::error::{Error, Result};

const MAX_BYTES: usize = 32 * 1024 * 1024;

pub struct ImageDownloads(Client);

impl ImageDownloads {
    pub fn new() -> Result<Self> {
        Ok(Self(
            Client::builder()
                .user_agent(concat!(
                    "Ganymede/",
                    env!("CARGO_PKG_VERSION"),
                    " (https://github.com/jaoangeloni/ganymede)"
                ))
                .https_only(true)
                .no_proxy()
                .dns_resolver2(PublicDns)
                .timeout(Duration::from_secs(12))
                .redirect(Policy::custom(|attempt| {
                    if attempt.previous().len() < 5 && allows_url(attempt.url()) {
                        attempt.follow()
                    } else {
                        attempt.stop()
                    }
                }))
                .build()?,
        ))
    }

    pub async fn get(&self, url: Url) -> Result<Vec<u8>> {
        let response = self.0.get(url).send().await?.error_for_status()?;
        if !response.status().is_success() {
            return Err(Error::Input("the image could not be downloaded"));
        }
        read_body(response, MAX_BYTES).await
    }
}

pub async fn read_body(mut response: Response, limit: usize) -> Result<Vec<u8>> {
    let mut bytes = Vec::new();
    while let Some(chunk) = response.chunk().await? {
        if chunk.len() > limit - bytes.len() {
            return Err(Error::Input("the response is too large"));
        }
        bytes.extend_from_slice(&chunk);
    }
    Ok(bytes)
}

pub fn allows_url(url: &Url) -> bool {
    url.scheme() == "https"
        && url.port().is_none()
        && url.username().is_empty()
        && url.password().is_none()
        && url.domain().is_some_and(|host| host.trim_end_matches('.').contains('.'))
}

struct PublicDns;

impl Resolve for PublicDns {
    fn resolve(&self, name: Name) -> Resolving {
        Box::pin(async move {
            let addresses = tauri::async_runtime::spawn_blocking(move || {
                (name.as_str(), 0)
                    .to_socket_addrs()
                    .map(|addrs| addrs.filter(|addr| public_ip(addr.ip())).collect::<Vec<_>>())
            })
            .await??;
            if addresses.is_empty() {
                return Err(
                    io::Error::new(io::ErrorKind::PermissionDenied, "only public image hosts are allowed").into()
                );
            }
            Ok(Box::new(addresses.into_iter()) as Addrs)
        })
    }
}

fn public_ip(ip: IpAddr) -> bool {
    match ip.to_canonical() {
        IpAddr::V4(ip) => {
            !ip.is_private()
                && !ip.is_loopback()
                && !ip.is_link_local()
                && !ip.is_documentation()
                && !matches!(
                    ip.octets(),
                    [0 | 224..=255, ..] | [100, 64..=127, ..] | [192, 0, 0, _] | [198, 18 | 19, ..]
                )
        }
        IpAddr::V6(ip) => {
            matches!(ip.segments(), [0x2000..=0x3fff, ..])
                && !matches!(ip.segments(), [0x2001, 0..=0x01ff | 0x0db8, ..] | [0x2002 | 0x3fff, ..])
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_plain_https_hosts_are_allowed() {
        let allowed = |url: &str| allows_url(&Url::parse(url).unwrap());
        assert!(allowed("https://example.com/photo.jpg"));
        for url in [
            "http://example.com/photo.jpg",
            "https://example.com:8443/photo.jpg",
            "https://user:secret@example.com/photo.jpg",
            "https://localhost/photo.jpg",
            "https://127.0.0.1/photo.jpg",
        ] {
            assert!(!allowed(url), "{url}");
        }
    }

    #[test]
    fn private_addresses_are_refused() {
        let public = |ip: &str| public_ip(ip.parse().unwrap());
        assert!(public("93.184.216.34"));
        assert!(public("2606:2800:220:1::1"));
        for ip in ["10.0.0.1", "127.0.0.1", "169.254.169.254", "100.64.0.1", "::1", "::ffff:192.168.0.1", "fd00::1"] {
            assert!(!public(ip), "{ip}");
        }
    }
}
