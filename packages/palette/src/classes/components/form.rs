//! Form component classes (Input, Checkbox, Radio, Select, etc.)

use serde::{Deserialize, Serialize};

use crate::classes::UtilityClass;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum Input {
    Input,
    Wrapper,
}

impl UtilityClass for Input {
    fn as_suffix(&self) -> &'static str {
        match self {
            Input::Input => "input",
            Input::Wrapper => "input-wrapper",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CheckboxClass {
    Checkbox,
    Sm,
    Md,
    Lg,
    Checked,
    Disabled,
    Label,
    Input,
    Icon,
    Text,
}

impl UtilityClass for CheckboxClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            CheckboxClass::Checkbox => "checkbox",
            CheckboxClass::Sm => "checkbox-sm",
            CheckboxClass::Md => "checkbox-md",
            CheckboxClass::Lg => "checkbox-lg",
            CheckboxClass::Checked => "checkbox-checked",
            CheckboxClass::Disabled => "checkbox-disabled",
            CheckboxClass::Label => "checkbox-label",
            CheckboxClass::Input => "checkbox-input",
            CheckboxClass::Icon => "checkbox-icon",
            CheckboxClass::Text => "checkbox-text",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum FileUploadClass {
    FileUploadWrapper,
    FileUpload,
    Idle,
    Dragging,
    Uploading,
    Success,
    Error,
}

impl UtilityClass for FileUploadClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            FileUploadClass::FileUploadWrapper => "file-upload-wrapper",
            FileUploadClass::FileUpload => "file-upload",
            FileUploadClass::Idle => "file-upload-idle",
            FileUploadClass::Dragging => "file-upload-dragging",
            FileUploadClass::Uploading => "file-upload-uploading",
            FileUploadClass::Success => "file-upload-success",
            FileUploadClass::Error => "file-upload-error",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum CascaderClass {
    Wrapper,
    Cascader,
    Sm,
    Md,
    Lg,
    Disabled,
    Open,
    Display,
    Text,
    Clear,
    Arrow,
    Dropdown,
    Menu,
    MenuList,
    MenuItem,
    MenuItemSelected,
    MenuItemDisabled,
    MenuItemArrow,
}

impl UtilityClass for CascaderClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            CascaderClass::Wrapper => "cascader-wrapper",
            CascaderClass::Cascader => "cascader",
            CascaderClass::Sm => "cascader-sm",
            CascaderClass::Md => "cascader-md",
            CascaderClass::Lg => "cascader-lg",
            CascaderClass::Disabled => "cascader-disabled",
            CascaderClass::Open => "cascader-open",
            CascaderClass::Display => "cascader-display",
            CascaderClass::Text => "cascader-text",
            CascaderClass::Clear => "cascader-clear",
            CascaderClass::Arrow => "cascader-arrow",
            CascaderClass::Dropdown => "cascader-dropdown",
            CascaderClass::Menu => "cascader-menu",
            CascaderClass::MenuList => "cascader-menu-list",
            CascaderClass::MenuItem => "cascader-menu-item",
            CascaderClass::MenuItemSelected => "cascader-menu-item-selected",
            CascaderClass::MenuItemDisabled => "cascader-menu-item-disabled",
            CascaderClass::MenuItemArrow => "cascader-menu-item-arrow",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum NumberInputClass {
    Wrapper,
    Button,
    Input,
}

impl UtilityClass for NumberInputClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            NumberInputClass::Wrapper => "number-input-wrapper",
            NumberInputClass::Button => "number-input-button",
            NumberInputClass::Input => "number-input-input",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum TransferClass {
    Transfer,
    Operations,
    Operation,
    Panel,
    PanelHeader,
    PanelCheckbox,
    PanelTitle,
    PanelCount,
    PanelSearch,
    PanelInput,
    PanelList,
    PanelItem,
    PanelItemSelected,
    PanelItemDisabled,
    PanelEmpty,
    ItemCheckbox,
    ItemLabel,
}

impl UtilityClass for TransferClass {
    fn as_suffix(&self) -> &'static str {
        match self {
            TransferClass::Transfer => "transfer",
            TransferClass::Operations => "transfer-operations",
            TransferClass::Operation => "transfer-operation",
            TransferClass::Panel => "transfer-panel",
            TransferClass::PanelHeader => "transfer-panel-header",
            TransferClass::PanelCheckbox => "transfer-panel-checkbox",
            TransferClass::PanelTitle => "transfer-panel-title",
            TransferClass::PanelCount => "transfer-panel-count",
            TransferClass::PanelSearch => "transfer-panel-search",
            TransferClass::PanelInput => "transfer-panel-input",
            TransferClass::PanelList => "transfer-panel-list",
            TransferClass::PanelItem => "transfer-panel-item",
            TransferClass::PanelItemSelected => "transfer-panel-item-selected",
            TransferClass::PanelItemDisabled => "transfer-panel-item-disabled",
            TransferClass::PanelEmpty => "transfer-panel-empty",
            TransferClass::ItemCheckbox => "transfer-item-checkbox",
            TransferClass::ItemLabel => "transfer-item-label",
        }
    }
}

