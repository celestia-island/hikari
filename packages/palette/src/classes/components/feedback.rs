//! Feedback component classes (Modal, Toast, Alert, etc.)

use serde::{Deserialize, Serialize};

use crate::classes::UtilityClass;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TooltipClass {
    Tooltip,
    TooltipWrapper,
    TooltipTrigger,
    TooltipVisible,
    TooltipTop,
    TooltipBottom,
    TooltipLeft,
    TooltipRight,
    TooltipContent,
    TooltipArrow,
    TooltipArrowTop,
    TooltipArrowBottom,
    TooltipArrowLeft,
    TooltipArrowRight,
}

impl UtilityClass for TooltipClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            TooltipClass::Tooltip => "tooltip",
            TooltipClass::TooltipWrapper => "tooltip-wrapper",
            TooltipClass::TooltipTrigger => "tooltip-trigger",
            TooltipClass::TooltipVisible => "tooltip-visible",
            TooltipClass::TooltipTop => "tooltip-top",
            TooltipClass::TooltipBottom => "tooltip-bottom",
            TooltipClass::TooltipLeft => "tooltip-left",
            TooltipClass::TooltipRight => "tooltip-right",
            TooltipClass::TooltipContent => "tooltip-content",
            TooltipClass::TooltipArrow => "tooltip-arrow",
            TooltipClass::TooltipArrowTop => "tooltip-arrow-top",
            TooltipClass::TooltipArrowBottom => "tooltip-arrow-bottom",
            TooltipClass::TooltipArrowLeft => "tooltip-arrow-left",
            TooltipClass::TooltipArrowRight => "tooltip-arrow-right",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DropdownClass {
    Overlay,
    OverlayDimmed,
    Dropdown,
}

impl UtilityClass for DropdownClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            DropdownClass::Overlay => "dropdown-overlay",
            DropdownClass::OverlayDimmed => "dropdown-overlay-dimmed",
            DropdownClass::Dropdown => "dropdown",
        }
    }
}

