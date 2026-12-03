//! `DataRef` — the JSON Pointer that addresses one value inside a surface's
//! data model.
//!
//! Patches address values, not whole documents: `PatchData` sets and removes
//! by pointer, and a `TypedAction`'s context maps event fields to the
//! pointers the host must resolve before it calls back. The syntax is RFC 6901
//! restricted to the shapes a surface actually uses — absolute (`/`-rooted)
//! with non-empty segments — so a typo is a parse error at the producer rather
//! than a silent no-op at the consumer.
//!
//! Deserialization always validates. Accepting the derived `String` visitor
//! would let an unchecked pointer in from the wire, which is exactly where it
//! can do damage.

use serde::{Deserialize, Deserializer, Serialize, Serializer};

/// A validated, absolute JSON Pointer into a surface's data model.
///
/// The inner string is the pointer *with* its leading `/`, i.e. exactly the
/// RFC 6901 token sequence — `DataRef::parse("/temps/0")`. On the wire it is a
/// plain JSON string, so the TypeScript side is just `type DataRef = string`
/// and validation happens on either side of the boundary by parsing.
#[derive(Clone, PartialEq, Eq, PartialOrd, Ord, Hash, Debug)]
pub struct DataRef(String);

/// Why a string is not a valid [`DataRef`].
#[derive(Clone, PartialEq, Eq, Debug)]
pub enum DataRefError {
    /// The empty string: a pointer must name at least one segment.
    Empty,
    /// Missing the leading `/` — relative pointers are not addressable.
    MissingLeadingSlash,
    /// A segment is empty (`//`, or a trailing `/`).
    EmptySegment {
        /// Index of the offending (empty) segment in the pointer.
        index: usize,
    },
    /// A `~` that is not part of a `~0` / `~1` escape.
    InvalidEscape {
        /// Index of the `~` inside the pointer.
        index: usize,
    },
}

impl std::fmt::Display for DataRefError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Empty => write!(f, "data pointer is empty"),
            Self::MissingLeadingSlash => write!(f, "data pointer must start with '/'"),
            Self::EmptySegment { index } => {
                write!(f, "data pointer has an empty segment at index {index}")
            }
            Self::InvalidEscape { index } => {
                write!(f, "data pointer has an invalid '~' escape at index {index}")
            }
        }
    }
}

impl std::error::Error for DataRefError {}

impl DataRef {
    /// Validate `raw` and wrap it.
    pub fn parse(raw: impl Into<String>) -> Result<Self, DataRefError> {
        let raw = raw.into();
        Self::validate(&raw)?;
        Ok(Self(raw))
    }

    /// The checked form of the raw pointer rules.
    pub fn validate(raw: &str) -> Result<(), DataRefError> {
        if raw.is_empty() {
            return Err(DataRefError::Empty);
        }
        if !raw.starts_with('/') {
            return Err(DataRefError::MissingLeadingSlash);
        }
        // `raw` starts with `/`; every segment begins right after a `/`, so an
        // empty run between two separators (or after the last one) is an empty
        // segment. "/" itself is one empty segment.
        for (index, segment) in raw[1..].split('/').enumerate() {
            if segment.is_empty() {
                return Err(DataRefError::EmptySegment { index });
            }
        }
        let bytes = raw.as_bytes();
        for (index, byte) in bytes.iter().enumerate() {
            if *byte != b'~' {
                continue;
            }
            match bytes.get(index + 1) {
                Some(b'0') | Some(b'1') => {}
                _ => return Err(DataRefError::InvalidEscape { index }),
            }
        }
        Ok(())
    }

    /// The pointer exactly as it travels on the wire.
    pub fn as_str(&self) -> &str {
        &self.0
    }

    /// Consume the wrapper, yielding the wire string.
    pub fn into_string(self) -> String {
        self.0
    }

    /// The same pointer, viewed as a walkable one.
    pub fn pointer(&self) -> DataPointer<'_> {
        DataPointer::new(&self.0)
    }
}

impl std::fmt::Display for DataRef {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.0)
    }
}

impl std::str::FromStr for DataRef {
    type Err = DataRefError;

    fn from_str(raw: &str) -> Result<Self, Self::Err> {
        Self::parse(raw)
    }
}

impl AsRef<str> for DataRef {
    fn as_ref(&self) -> &str {
        &self.0
    }
}

impl Serialize for DataRef {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.0)
    }
}

impl<'de> Deserialize<'de> for DataRef {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        // Borrow where the format allows it; otherwise own the string.
        let raw = <std::borrow::Cow<'de, str> as Deserialize>::deserialize(deserializer)?;
        Self::parse(raw.into_owned()).map_err(serde::de::Error::custom)
    }
}

/// One decoded segment of a [`DataRef`].
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Segment<'a> {
    /// A decoded object key, or an array index written as text.
    Field(&'a str),
}

impl<'a> Segment<'a> {
    /// The segment's text.
    pub fn as_str(self) -> &'a str {
        match self {
            Self::Field(field) => field,
        }
    }

    /// The segment as an array index, if it is a canonical one (`0`, `7` … —
    /// no leading zeros, no sign, no overflow).
    pub fn as_index(self) -> Option<usize> {
        let Self::Field(field) = self;
        if field.is_empty() || (field.len() > 1 && field.starts_with('0')) {
            return None;
        }
        let mut value: usize = 0;
        for byte in field.bytes() {
            if !byte.is_ascii_digit() {
                return None;
            }
            value = value
                .checked_mul(10)?
                .checked_add(usize::from(byte - b'0'))?;
        }
        Some(value)
    }
}

/// A borrowed view of a JSON Pointer with RFC 6901 escape decoding.
///
/// Built from a [`DataRef`] it is guaranteed well-formed; built with
/// [`DataPointer::new`] the caller vouches for `/`-rooting.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct DataPointer<'a> {
    raw: &'a str,
}

impl<'a> DataPointer<'a> {
    /// View `raw` as a pointer (no validation — use [`DataRef::parse`] for
    /// untrusted input).
    pub fn new(raw: &'a str) -> Self {
        Self { raw }
    }

    /// The undecoded pointer text.
    pub fn as_str(self) -> &'a str {
        self.raw
    }

    /// The decoded segments, outermost first. An empty pointer yields no
    /// segments (the whole document).
    pub fn segments(self) -> impl Iterator<Item = Segment<'a>> + 'a {
        let body = self.raw.strip_prefix('/');
        // An empty remainder is the whole document, not one empty segment.
        let body = body.filter(|body| !body.is_empty());
        body.into_iter()
            .flat_map(|body| body.split('/'))
            .map(Segment::Field)
    }

    /// Walk `document` (a [`serde_json::Value`]) along this pointer.
    ///
    /// `Ok(None)` means the pointer names a value the document does not have —
    /// a producer bug or a stale patch, not a decode error. When the pointer
    /// does not even *fit* the document (a field on an array, an index on an
    /// object) the error names the segment instead of silently returning
    /// `None`.
    pub fn resolve(
        self,
        document: &serde_json::Value,
    ) -> Result<Option<&serde_json::Value>, PointerMismatch> {
        let mut cursor = document;
        for (depth, segment) in self.segments().enumerate() {
            match (cursor, segment) {
                (serde_json::Value::Object(map), Segment::Field(key)) => match map.get(key) {
                    Some(next) => cursor = next,
                    None => return Ok(None),
                },
                (serde_json::Value::Array(items), segment) => {
                    let index = segment
                        .as_index()
                        .ok_or(PointerMismatch::NotAnIndex { depth })?;
                    match items.get(index) {
                        Some(next) => cursor = next,
                        None => return Ok(None),
                    }
                }
                _ => return Err(PointerMismatch::NotContainer { depth }),
            }
        }
        Ok(Some(cursor))
    }
}

/// Why a pointer could not be walked over a document.
#[derive(Clone, PartialEq, Eq, Debug)]
pub enum PointerMismatch {
    /// A segment addressed a field of a scalar, or an index of an object.
    NotContainer {
        /// Position of the offending segment.
        depth: usize,
    },
    /// An array was addressed with something that is not a canonical index.
    NotAnIndex {
        /// Position of the offending segment.
        depth: usize,
    },
}

impl std::fmt::Display for PointerMismatch {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::NotContainer { depth } => {
                write!(f, "pointer segment {depth} does not fit the document shape")
            }
            Self::NotAnIndex { depth } => {
                write!(f, "pointer segment {depth} is not an array index")
            }
        }
    }
}

impl std::error::Error for PointerMismatch {}
