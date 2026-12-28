//! Layout components
//!
//! This module provides layout components for building application structures:
//! - Content - Main content area
//! - Footer - Footer content
//! - Container - Responsive content container
//! - FlexBox - Flexible box layout component
//! - Section - Content section component
//! - ScrollbarContainer - Custom scrollbar component
//! - Divider - Visual divider line
//! - Space - Spacing component
//!

// The action-bar slot palette and render order — the Rust half of Vue's
// `useActionBar` ordering contract (`SLOT_RANK` + `orderActionRegistrations`).
// Pure (no component, no sheet), so it is not registered in `styled.rs`.
pub mod action_bar;
pub mod admin_header;
pub mod admin_shell;
pub mod admin_table_page;
pub mod affix_picker;
pub mod container;
pub mod content;
pub mod divider;
pub mod dock_bar;
pub mod face_shell;
pub mod flex;
mod footer;
pub mod header_picker;
pub mod locale_picker;
pub mod locale_picker_popup;
pub mod nav_item;
pub mod nav_sidebar;
pub mod page_header;
pub mod pane_holder;
mod scrollbar;
// The scroll-scope / wheel-arbiter pure half — the Rust mirror of Vue's
// `useScrollScope.ts` pure functions (constants, registry snapshot, decision
// table, remaining-range helpers, residual relay). Pure (no component, no
// sheet), so it is not registered in `styled.rs`.
pub mod scroll_scope;
mod section;
pub mod section_card;
pub mod share_bar;
pub mod sidebar_rail_swap;
pub mod sidebar_rail_toggle;
pub mod solar_location_setting;
mod space;
pub mod status_bar;
pub mod status_pill;
pub mod status_row;
pub mod step_flow;
pub mod title_bar;
pub mod window_controls;

pub use admin_header::*;
pub use admin_shell::*;
pub use admin_table_page::*;
pub use affix_picker::*;
pub use container::*;
pub use content::*;
pub use divider::*;
pub use dock_bar::*;
pub use face_shell::*;
pub use flex::*;
pub use footer::*;
pub use header_picker::*;
pub use locale_picker::*;
pub use locale_picker_popup::*;
pub use nav_item::*;
pub use nav_sidebar::*;
pub use page_header::*;
pub use pane_holder::*;
pub use scrollbar::*;
pub use section::*;
pub use section_card::*;
pub use share_bar::*;
pub use sidebar_rail_swap::*;
pub use sidebar_rail_toggle::*;
pub use solar_location_setting::*;
pub use space::*;
pub use status_bar::*;
pub use status_pill::*;
pub use status_row::*;
pub use step_flow::*;
pub use title_bar::*;
pub use window_controls::*;
