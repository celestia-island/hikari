// packages/components/src/display/drag_layer.rs
// DragLayer component

use hikari_palette::classes::{ClassesBuilder, DragLayerClass, UtilityClass};

use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct DragLayerComponent;

#[derive(Clone, PartialEq, Debug, Default)]
pub struct DragItem {
    pub id: String,
    pub label: String,
    pub item_type: String,
}

#[define_props]
pub struct DragLayerProps {
    #[default]
    pub drag_item: Option<DragItem>,

    #[default]
    pub position: (i32, i32),

    #[default]
    pub is_dragging: bool,

    #[default]
    pub show_drop_zones: bool,

    #[default]
    pub class: String,
}

///
#[component]
pub fn DragLayer(props: DragLayerProps) -> Element {
    if !props.is_dragging {
        return VNode::empty();
    }

    let (x, y) = props.position;

    let container_classes = ClassesBuilder::new()
        .add(DragLayerClass::Container)
        .add_raw(&props.class)
        .build();

    rsx! {
        div { class: container_classes,

            // Drop zone overlay
            if props.show_drop_zones {
                div { class: DragLayerClass::DropZoneOverlay.as_class(),
                    div {
                        class: DragLayerClass::DropZone.as_class(),
                        style: "top: 50%; left: 50%; transform: translate(-50%, -50%);",
                        "Drop here"
                    }
                }
            }

            // Drag preview
            if let Some(ref item) = props.drag_item {
                div {
                    class: DragLayerClass::DragPreview.as_class(),
                    style: "left: {x}px; top: {y}px;",

                    div { class: DragLayerClass::DragPreviewContent.as_class(),
                        span { class: DragLayerClass::DragPreviewLabel.as_class(), "{item.label.clone()}" }
                        span { class: DragLayerClass::DragPreviewType.as_class(), "{item.item_type.clone()}" }
                    }
                }
            }
        }
    }
}

impl StyledComponent for DragLayerComponent {
    fn styles() -> &'static str {
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkDragLayer.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "drag-layer"
    }
}
