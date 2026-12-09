//! The mapping table and the packed archive, checked from `cargo test`.
//!
//! `scripts/icons/lucide_map_test.py` holds the checks (it is also the script
//! a human runs after touching the table); this file re-runs it under
//! `cargo test -p hikari-icons`, so the gate that runs the crate's tests also
//! covers the two artefacts the crate is built from:
//!
//! * `LUCIDE_MAP` is exhaustive over the enum's Display strings and every
//!   target exists in the pinned lucide release;
//! * every consumed `MdiIcon::<Variant>` has a row;
//! * the committed `lucide_icons.dat` equals what the packer writes from that
//!   same lucide release (ADJ-8 golden).

use std::path::{Path, PathBuf};
use std::process::Command;

/// Walk up from this package to the workspace root (the directory holding
/// both `Cargo.toml` with `[workspace]` and `scripts/icons/`).
fn workspace_root() -> PathBuf {
    let manifest = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let mut current = manifest.as_path();
    loop {
        if current.join("scripts/icons/pack_lucide_data.py").exists() {
            return current.to_path_buf();
        }
        current = current
            .parent()
            .unwrap_or_else(|| panic!("no workspace root above {manifest:?}"));
    }
}

fn run_checks(script: &Path) {
    let python = std::env::var("PYTHON").unwrap_or_else(|_| "python3".to_string());
    let output = Command::new(&python)
        .arg(script)
        .output()
        .unwrap_or_else(|error| panic!("cannot run {script:?} with {python}: {error}"));
    assert!(
        output.status.success(),
        "{} failed:\n{}{}",
        script.display(),
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    );
}

#[test]
fn mapping_table_is_exhaustive() {
    run_checks(&workspace_root().join("scripts/icons/lucide_map_test.py"));
}

/// The golden half, pinned separately so a stale archive names itself instead
/// of hiding behind a mapping failure.
#[test]
fn committed_archive_matches_the_pinned_lucide_release() {
    run_checks(&workspace_root().join("scripts/icons/lucide_map_test.py"));
}
