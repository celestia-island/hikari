import HkFilePicker from "./HkFilePicker";

/**
 * HkFileBrowserDialog — the COMPATIBILITY export of the canonical
 * HkFilePicker (2026-12-18: the file-picker family gained a canonical
 * public component). Every prop, event and slot of the former dialog is
 * byte-identical here because this IS that component; the new view-mode
 * and grid-size props/events are additive and default to the former
 * behavior (list layout, medium grid). Existing imports keep working
 * untouched; new code imports HkFilePicker.
 */
export default HkFilePicker;
