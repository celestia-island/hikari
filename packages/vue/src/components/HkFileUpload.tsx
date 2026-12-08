import { Upload } from "lucide-vue-next";

import { defineComponent, ref, type PropType } from "vue";

import "./HkFileUpload.scss";

/** The box's visual state. Five variants like the Rust crate's
 *  `FileUploadStatus`, but note the reachability contract: the component
 *  itself only ever writes `success` (a non-empty change). `dragging`,
 *  `uploading` and `error` are declared surface whose code paths were
 *  removed with the OS-file drop half (`basic/file_upload.rs`, ledger L88) —
 *  and the status flag is private (no prop takes it), so a host cannot
 *  drive them through the declared surface either; the variants and
 *  modifier classes stay for the stable shape. */
export type HkFileUploadStatus = "idle" | "dragging" | "uploading" | "success" | "error";

const STATUS_CLASS: Record<HkFileUploadStatus, string | null> = {
  idle: null,
  dragging: "hk-file-upload-dragging",
  uploading: "hk-file-upload-uploading",
  success: "hk-file-upload-success",
  error: "hk-file-upload-error",
};

export default defineComponent({
  name: "HkFileUpload",
  props: {
    /** Forwards to the native input's `multiple`. */
    multiple: { type: Boolean, default: false },
    /** Plain string on the native input (empty by default, so no filter). */
    accept: { type: String, default: "" },
    /** 10MB by default. Declared but never compared — the Rust surface
     *  declares it and nothing reads it; the mirror keeps that shape. */
    maxSize: { type: Number, default: 10485760 },
    /** Shows the picked-names list while files have been recorded. */
    showPreview: { type: Boolean, default: true },
    /** The copy inside the box. The default is the crate's own literal, not
     *  a Vue canonical string — pass your own if the "drag" promise matters,
     *  because only the click half is real (the drop path was removed). */
    uploadText: { type: String, default: "Click or drag file to upload" },
    /** Extra class on the full-width wrapper (not on the dashed box). */
    class: { type: String, default: "" },
    /** Inline style on the wrapper (not on the dashed box). */
    style: { type: String, default: "" },
    /** Receives the change value's names, split on commas and trimmed — the
     *  same raw strings the browser puts in the input's value, not leaf
     *  names. Fired in the same breath as the preview list is stored. */
    onFiles: {
      type: Function as PropType<(files: string[]) => void>,
      default: undefined,
    },
    /** Declared surface: no code path in the component writes it. */
    onError: {
      type: Function as PropType<(message: string) => void>,
      default: undefined,
    },
  },
  setup(props) {
    const status = ref<HkFileUploadStatus>("idle");
    const files = ref<string[]>([]);

    // Nothing here is browser-only: the report is built from the input's
    // value alone, exactly like the Rust change handler.
    const onChange = (event: Event) => {
      const value = (event.target as HTMLInputElement).value;
      if (!value) return;

      const selected = value
        .split(",")
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
      if (selected.length === 0) return;

      files.value = selected;
      props.onFiles?.(selected);
      status.value = "success";
    };

    return () => {
      const statusClass = STATUS_CLASS[status.value];
      return (
        <div
          class={["hk-file-upload-wrapper", props.class || null]}
          style={props.style || null}
        >
          <div class={["hk-file-upload", statusClass]}>
            {/* The transparent native input IS the interactive element: it
                covers the box, so a press anywhere opens the picker. */}
            <input
              type="file"
              multiple={props.multiple}
              accept={props.accept}
              style="position: absolute; width: 100%; height: 100%; top: 0; left: 0; opacity: 0; cursor: pointer;"
              onChange={onChange}
            />
            <div class="hk-file-upload-area" style="pointer-events: none;">
              <Upload size={32} class="hk-file-upload-icon" aria-hidden="true" />
              <p class="hk-file-upload-text">{props.uploadText}</p>
              {props.showPreview && files.value.length > 0 ? (
                <div class="hk-file-upload-preview">
                  {files.value.map((file) => (
                    <div class="hk-file-upload-file">{file}</div>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      );
    };
  },
});
