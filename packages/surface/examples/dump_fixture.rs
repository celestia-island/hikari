//! Print the Rust render of a surface fixture.
//!
//!     cargo run -p hikari-surface --example dump_fixture --features render
//!
//! The parity comparator (scripts/surface_parity.py) runs this and the Vue
//! SSR dump over the SAME fixture and compares the two page bodies.

use hikari_surface::SurfaceMessage;
use hikari_surface::render::{NodeTable, render_surface_frame};

fn main() {
    let path = std::env::args()
        .nth(1)
        .unwrap_or_else(|| "packages/surface/fixtures/batch1.surface.json".to_string());
    let raw = std::fs::read_to_string(&path)
        .unwrap_or_else(|error| panic!("cannot read {path}: {error}"));
    let message: SurfaceMessage = serde_json::from_str(&raw)
        .unwrap_or_else(|error| panic!("{path} is not a surface: {error}"));
    let SurfaceMessage::OpenSurface {
        surface_id,
        catalog_revision,
        components,
        ..
    } = message
    else {
        panic!("{path} is not an openSurface");
    };
    let table = NodeTable::new(components);
    let html = render_surface_frame(&table, surface_id.as_str(), &catalog_revision)
        .unwrap_or_else(|error| panic!("render failed: {error}"));
    println!("{html}");
}
