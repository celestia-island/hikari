//! Every component stylesheet compiles with only what a PUBLISHED crate
//! has -- judged by the compiler `scss!` runs, not by a parser of our own.
//!
//! # What broke
//!
//! `packages/components` ships `src/styles/**/*.scss` and compiles each sheet
//! through `tairitsu_macros::scss!`, whose `file_load_paths` searches, in
//! order: the sheet's own directory, the crate root, then a SIBLING theme
//! checkout (`packages/theme/styles` in the monorepo, `hikari-theme-<ver>`
//! beside a registry crate). Only the first two exist in `cargo package`'s
//! `target/package/<crate>-<ver>/` and in a registry build, so a sheet that
//! resolved an import through the third made the crate uncompilable from
//! crates.io. The fix vendors the two partials the sheets need
//! (`variables.scss`, `mixins.scss`) at the crate root.
//!
//! # Why the judge is grass
//!
//! The previous guard parsed `@use` lines with regexes to decide which
//! imports "escape" the crate and tried to mirror grass's resolution by hand.
//! Four review rounds each found a bypass (a bare `base`, a `../` chain with
//! no `theme/` in it, a comment glued to the keyword, `@use` with no space).
//! A hand-written mirror of a compiler is the wrong judge, so this file hands
//! every sheet to grass -- `packages/builder`'s compiler
//! (`packages/builder/build.rs`) -- and lets resolution succeed or fail.
//! No sheet's text is read here; the sheets are enumerated by walking the
//! directory.
//!
//! # How "a published crate" is modelled
//!
//! Two knobs, because load paths alone cannot say it:
//!
//! - **Load paths** `[sheet's own directory, crate root]`: `file_load_paths`'
//!   first two members, in its order, with the theme walk cut off.
//! - **Filesystem** confined to the crate root ([`PublishedCrateFs`]). grass
//!   resolves every url against the importing sheet's own directory BEFORE it
//!   consults any load path (`find_import` in grass_compiler 0.13: "Imports
//!   will always be resolved relative to the current file first"), and no
//!   option turns that off. In the monorepo a `../../../../theme/styles/
//!   variables` url therefore lands on the sibling whatever the load paths say.
//!   MUT:M4, MUT:M5, MUT:M6, MUT:M10 (each such a url -> A red only because
//!   the filesystem is confined; with load paths alone they compiled).
//!   `Options::fs` is the one knob through which every `is_file` / `is_dir`
//!   / `read` grass performs can be answered the way an unpacked crate would:
//!   nothing there.
//!
//! # What each test proves
//!
//! - **A** (`a_every_sheet_compiles_with_only_what_a_published_crate_has`):
//!   every sheet but `index.scss` compiles under the published-crate
//!   condition. The load-bearing one: red the moment an import resolves only
//!   through a sibling. MUT, each red here by the compiler's own "Can't find
//!   stylesheet to import": a relative sibling url (`@use
//!   '../../../../theme/styles/variables'` in `transfer.scss`), a bare
//!   unvendored partial (`@use 'base'` in `arrow.scss`), a `../` chain with no
//!   `theme/` in it (`@use '../styles/variables'`), a comment glued to the
//!   keyword (`@use/*c*/'..'`), no space after the keyword (`@use'..'`), a
//!   newline inside the at-rule (`@use // c` newline `  '..'`), both vendored
//!   partials moved into a subdirectory, and an import from the Vue package
//!   (`'../../../../vue/src/components/hikari-vars'`). Stays green for `@use
//!   '../../../variables'` (a relative url that lands ON the crate-root
//!   copy), `@use` newline `'variables'` and `@use'variables'`: all three are
//!   the same import to grass.
//! - **B** (`b_the_sibling_theme_on_the_load_path_changes_no_output`): in the
//!   monorepo, putting `packages/theme/styles` on the load paths (the
//!   macro's third member) changes no sheet's output by a byte -- the sheets
//!   read the vendored copies, not a different file of the same name in the
//!   sibling. MUT: rename `packages/theme/styles/` wholesale -> red.
//! - **C** (`c_vendored_partials_sit_at_the_crate_root_and_match_the_theme`):
//!   the two structural facts the compiler cannot check. Both vendored
//!   partials are files at the crate root (MUT: moved into a subdirectory ->
//!   red), and with the theme package present they are byte-identical to
//!   `packages/theme/styles/` (MUT: one byte appended to a copy -> red; that
//!   byte may be invisible to B).
//! - (`the_published_crate_view_ends_at_the_crate_root`): the confinement is
//!   not vacuous -- the crate's parent directory, reached directly or through
//!   `..`, is invisible to it; the crate's own files are not.
//!
//! # When B and C's comparison skip
//!
//! Only for a published crate running its tests: no `theme` package beside
//! this one (`sibling_theme_package`). A theme package WITHOUT its `styles/`
//! directory is a broken monorepo, not a published crate, and reds B and C
//! rather than skipping. A skip prints its reason; it is never taken silently.
//! MUT:M8 (styles/ renamed wholesale -> B and C red).
//!
//! `src/styles/index.scss` is excluded throughout: it is the workspace
//! builder's entry and reaches into the sibling by design (its header says
//! so); nothing in `src/` imports it.

use std::{fs, io, path::Path, path::PathBuf};

use grass::Fs;

/// The partials vendored at the crate root (the `[dependencies]` comment in
/// `Cargo.toml` says why), and the only theme files a sheet may resolve.
const VENDORED_PARTIALS: [&str; 2] = ["variables.scss", "mixins.scss"];

/// The workspace builder's entry sheet, the one sheet allowed to reach into
/// the sibling: `packages/builder/build.rs` compiles it from the workspace
/// root and it is not shipped compiled.
const WORKSPACE_ENTRY: &str = "index.scss";

/// This crate's root -- the directory `CARGO_MANIFEST_DIR` gives `scss!` at
/// compile time.
fn crate_root() -> &'static Path {
    Path::new(env!("CARGO_MANIFEST_DIR"))
}

fn styles_dir() -> PathBuf {
    crate_root().join("src").join("styles")
}

/// A path for a failure message: relative to the crate root when it can be.
fn shown(path: &Path) -> String {
    path.strip_prefix(crate_root())
        .unwrap_or(path)
        .display()
        .to_string()
}

/// Every `*.scss` under `src/styles/` except the workspace entry, found by
/// walking the directory and sorted so a failure list reads stably.
fn sheets() -> Vec<PathBuf> {
    fn walk(dir: &Path, out: &mut Vec<PathBuf>) {
        let mut entries: Vec<PathBuf> = fs::read_dir(dir)
            .unwrap_or_else(|e| panic!("cannot read {}: {e}", dir.display()))
            .map(|entry| entry.expect("directory entry").path())
            .collect();
        entries.sort();
        for path in entries {
            if path.is_dir() {
                walk(&path, out);
            } else if path.extension().is_some_and(|ext| ext == "scss") {
                out.push(path);
            }
        }
    }
    let mut out = Vec::new();
    walk(&styles_dir(), &mut out);
    out.retain(|path| path != &styles_dir().join(WORKSPACE_ENTRY));
    out
}

/// The load paths of a PUBLISHED crate: the first two members of the macro's
/// `file_load_paths` (`tairitsu-macros/src/scss.rs`), in its order -- the
/// sheet's own directory, then the crate root -- with its theme discovery
/// walk cut off.
fn published_load_paths(sheet: &Path) -> Vec<PathBuf> {
    vec![
        sheet
            .parent()
            .expect("a sheet has a directory")
            .to_path_buf(),
        crate_root().to_path_buf(),
    ]
}

/// The theme package beside this crate (`packages/theme` in the monorepo).
/// Its `Cargo.toml` is what tells a checkout with a sibling apart from a
/// published crate: a registry neighbour is `hikari-theme-<ver>`, never
/// `theme`. Returns the package's `styles/` directory.
/// comment-gate-ok: naming rule for a path lookup, not a behaviour claim; the
/// consequence is pinned by MUT:M8.
fn sibling_theme_package() -> Option<PathBuf> {
    let package = crate_root().parent()?.join("theme");
    package
        .join("Cargo.toml")
        .is_file()
        .then_some(package.join("styles"))
}

/// The monorepo arm of the macro's `discover_theme_styles_paths`: the
/// sibling's `styles/` directory, which `scss!` puts after the crate root.
/// `None` means a published crate. A theme package without `styles/` is not
/// one, and must not read as a skip.
fn monorepo_theme_styles() -> Option<PathBuf> {
    let styles = sibling_theme_package()?;
    assert!(
        styles.is_dir(),
        "{} exists but {} does not: a monorepo missing the sibling's styles, not a published crate (MUT: packages/theme/styles/ renamed wholesale)",
        crate_root()
            .parent()
            .expect("a crate root has a parent")
            .join("theme")
            .join("Cargo.toml")
            .display(),
        styles.display()
    );
    Some(styles)
}

/// The filesystem a PUBLISHED crate is compiled against: this crate's own
/// files and nothing beside them.
///
/// Load paths alone cannot express that (see the module docs): grass resolves
/// relative urls against the sheet itself before any load path, so the only
/// faithful knob is what the compiler can see. Every probe is canonicalised,
/// so `..` chains and symlinks are judged by where they land, not by how they
/// are spelled.
#[derive(Debug)]
struct PublishedCrateFs {
    /// Canonical, to compare like with like.
    root: PathBuf,
}

impl PublishedCrateFs {
    fn new() -> Self {
        Self {
            root: fs::canonicalize(crate_root()).expect("the crate root exists"),
        }
    }

    /// Where `path` really points, if that exists and is inside the crate.
    fn inside(&self, path: &Path) -> Option<PathBuf> {
        let real = fs::canonicalize(path).ok()?;
        real.starts_with(&self.root).then_some(real)
    }

    fn not_in_a_published_crate(path: &Path) -> io::Error {
        io::Error::new(
            io::ErrorKind::NotFound,
            format!("{}: not part of the published crate", path.display()),
        )
    }
}

impl Fs for PublishedCrateFs {
    fn is_dir(&self, path: &Path) -> bool {
        self.inside(path).is_some_and(|real| real.is_dir())
    }

    fn is_file(&self, path: &Path) -> bool {
        self.inside(path).is_some_and(|real| real.is_file())
    }

    fn read(&self, path: &Path) -> io::Result<Vec<u8>> {
        match self.inside(path) {
            Some(real) => fs::read(real),
            None => Err(Self::not_in_a_published_crate(path)),
        }
    }

    fn canonicalize(&self, path: &Path) -> io::Result<PathBuf> {
        self.inside(path)
            .ok_or_else(|| Self::not_in_a_published_crate(path))
    }
}

/// One compile, the way the repo does it: `packages/builder/build.rs`'s
/// options (SCSS, compressed), fed through `from_path` as `scss!` feeds a
/// `no_hash` file sheet, so relative urls resolve against the sheet's own
/// directory. `scss!` differs only in output style and in feeding hashed
/// sheets through `from_string`, whose relative probe starts at the process
/// cwd instead of the sheet; with the sheet's directory as the first load
/// path, everything that resolves here resolves there too. A and B differ
/// only in `fs` and `load_paths`.
fn compile(sheet: &Path, fs: &dyn Fs, load_paths: &[PathBuf]) -> grass::Result<String> {
    let options = grass::Options::default()
        .fs(fs)
        .style(grass::OutputStyle::Compressed)
        .input_syntax(grass::InputSyntax::Scss)
        .load_paths(load_paths);
    grass::from_path(sheet, &options)
}

#[test]
fn a_every_sheet_compiles_with_only_what_a_published_crate_has() {
    let sheets = sheets();
    assert!(
        !sheets.is_empty(),
        "no *.scss under {}: the walk is broken and this test is vacuous",
        styles_dir().display()
    );
    let published = PublishedCrateFs::new();
    let failed: Vec<String> = sheets
        .iter()
        .filter_map(|sheet| {
            compile(sheet, &published, &published_load_paths(sheet))
                .err()
                .map(|e| format!("{}: {e}", shown(sheet)))
        })
        .collect();
    assert!(
        failed.is_empty(),
        "{} of {} sheets need something a published crate does not have (load paths: [sheet dir, crate root]; filesystem: this crate only):\
         \n{}",
        failed.len(),
        sheets.len(),
        failed.join("\n\n")
    );
}

#[test]
fn b_the_sibling_theme_on_the_load_path_changes_no_output() {
    let Some(sibling) = monorepo_theme_styles() else {
        eprintln!(
            "b: SKIPPED -- no theme package beside {}, which is the published-crate condition; there is no sibling to put on the load paths",
            crate_root().display()
        );
        return;
    };
    let published = PublishedCrateFs::new();
    let sheets = sheets();
    let mut diverged = Vec::new();
    for sheet in &sheets {
        let published_css = compile(sheet, &published, &published_load_paths(sheet))
            .unwrap_or_else(|e| panic!("A is red for {}: {e}", shown(sheet)));
        let mut monorepo = published_load_paths(sheet);
        monorepo.push(sibling.clone());
        match compile(sheet, &grass::StdFs, &monorepo) {
            Ok(monorepo_css) if monorepo_css == published_css => {}
            Ok(monorepo_css) => diverged.push(format!(
                "{}: {} bytes with the sibling on the load path, {} without; first difference at byte {}",
                shown(sheet),
                monorepo_css.len(),
                published_css.len(),
                monorepo_css
                    .bytes()
                    .zip(published_css.bytes())
                    .position(|(a, b)| a != b)
                    .unwrap_or_else(|| monorepo_css.len().min(published_css.len()))
            )),
            Err(e) => diverged.push(format!(
                "{}: does not compile with the sibling on the load paths: {e}",
                shown(sheet)
            )),
        }
    }
    assert!(
        diverged.is_empty(),
        "{} of {} sheets read something else once the sibling is on the load paths -- the vendored copies are not what they resolve, or differ from {}:\n{}",
        diverged.len(),
        sheets.len(),
        sibling.display(),
        diverged.join("\n")
    );
}

#[test]
fn c_vendored_partials_sit_at_the_crate_root_and_match_the_theme() {
    for name in VENDORED_PARTIALS {
        let copy = crate_root().join(name);
        assert!(
            copy.is_file(),
            "{} is not a file at the crate root: scss! resolves a bare @use '{}' through [sheet dir, crate root], so the copy has to be here (MUT: vendored partials moved into a subdirectory)",
            copy.display(),
            name.trim_end_matches(".scss")
        );
    }
    let Some(styles) = monorepo_theme_styles() else {
        eprintln!(
            "c: comparison with packages/theme/styles SKIPPED -- no theme package beside {}, which is the published-crate condition",
            crate_root().display()
        );
        return;
    };
    for name in VENDORED_PARTIALS {
        let copy = fs::read(crate_root().join(name)).expect("checked to be a file above");
        let upstream_path = styles.join(name);
        let upstream = fs::read(&upstream_path).unwrap_or_else(|e| {
            panic!(
                "{} cannot be read ({e}): the vendored {name} has to stay byte-identical to it",
                upstream_path.display()
            )
        });
        assert!(
            copy == upstream,
            "{} ({} bytes) is not byte-identical to {} ({} bytes) (MUT: a byte appended to the vendored copy)",
            crate_root().join(name).display(),
            copy.len(),
            upstream_path.display(),
            upstream.len()
        );
    }
}

#[test]
fn the_published_crate_view_ends_at_the_crate_root() {
    let published = PublishedCrateFs::new();
    let parent = crate_root().parent().expect("a crate root has a parent");
    assert!(
        parent.is_dir(),
        "precondition: {} is a directory on the real filesystem",
        parent.display()
    );
    assert!(
        !published.is_dir(parent),
        "{} is visible to the published-crate view",
        parent.display()
    );
    assert!(
        !published.is_dir(&crate_root().join("..")),
        "`..` out of the crate root is visible to the published-crate view"
    );
    assert!(
        published.is_file(&crate_root().join(VENDORED_PARTIALS[0])),
        "the crate's own {} is invisible to the published-crate view",
        VENDORED_PARTIALS[0]
    );
}
