// hi-components/src/layout/container.rs
// Container component for responsive content wrapping

use hikari_palette::classes::{ClassesBuilder, ContainerClass};

use crate::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum ContainerSize {
    #[default]
    Medium,
    Small,
    Large,
    Xl,
}

#[define_props]
pub struct ContainerProps {
    #[default]
    pub children: Element,

    #[default]
    pub size: ContainerSize,

    #[default]
    pub max_width: Option<String>,

    #[default(false)]
    pub center: bool,

    #[default]
    pub class: String,
}

impl ContainerSize {
    pub fn max_width(&self) -> &'static str {
        match self {
            ContainerSize::Small => "640px",
            ContainerSize::Medium => "960px",
            ContainerSize::Large => "1200px",
            ContainerSize::Xl => "1400px",
        }
    }
}

///
///
///
#[component]
pub fn Container(props: ContainerProps) -> Element {
    let size_class = match props.size {
        ContainerSize::Small => ContainerClass::Sm,
        ContainerSize::Medium => ContainerClass::Md,
        ContainerSize::Large => ContainerClass::Lg,
        ContainerSize::Xl => ContainerClass::Xl,
    };

    // The retired `hk-container-rtl` literal used to be appended here when the
    // layout was RTL. No sheet -- no rule anywhere in the tree -- ever painted
    // it (the same shape the divider retired `hk-divider-rtl` for): the
    // container's own paint is inline (`max-width` / `margin-inline`), and
    // `container.scss` is direction-agnostic. Emitting a class nothing styles
    // only widens the DOM contract, so the emitter is gone and the render leg
    // below pins its absence instead. The `rtl` prop went with the literal (the
    // divider precedent), and the dead direction resolution went with it.
    let container_classes = ClassesBuilder::new()
        .add(ContainerClass::Container)
        .add(size_class)
        .add_if(ContainerClass::Centered, || props.center)
        .add_raw(&props.class)
        .build();

    let max_width = props
        .max_width
        .unwrap_or_else(|| props.size.max_width().to_string());

    let center_style = if props.center {
        "margin-inline-start: auto; margin-inline-end: auto;"
    } else {
        { "" }
    };

    rsx! {
        div {
            class: container_classes,
            style: "max-width: {max_width}; {center_style}",
            {props.children}
        }
    }
}

// `ContainerComponent` and its `StyledComponent` impl retired here. The struct
// was a marker with no `scss!` site and no `register` call anywhere (`styled.rs`
// never named it), so the impl's second, DIFFERENT `.hk-container*` value set
// shipped nowhere: `container.rs` carries no stylesheet, and the
// container is painted by `src/styles/components/container.scss` (sizes
// `sm/lg/xl/xxl`) plus the element's own inline `max-width` / `margin-inline`.
// The `hk-container-md` / `hk-container-centered` arms therefore have no rule
// anywhere -- not even a dead one -- and the correspondence guard's
// `container_inline_styles_are_registered_by_nobody` now pins the impl's
// ABSENCE instead of its unregisteredness.
