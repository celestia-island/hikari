/**
 * HkDateTimeField — nullable local date-time field built from HkDatePicker +
 * HkTimePicker.
 *
 * The public model is either "" (unset) or the local wall-clock string
 * `YYYY-MM-DDTHH:mm` — never a partial value and never a UTC instant (the
 * form owns timezone interpretation). Use HkDateTimePicker when a required
 * `Date` value is the contract; this field is the string-facing sibling.
 *
 * Both pickers are controlled by local drafts. While only one half is picked
 * the draft shows it but the public model stays unchanged; once both halves
 * exist the composed string is emitted. The child pickers' own clear buttons
 * are disabled in favor of ONE field-level clear, so clearing can never leave
 * a half-cleared model; an external "" resets both drafts. External invalid
 * strings are displayed as unset and are never rewritten by the component.
 */
import { X } from "lucide-vue-next";
import { computed, defineComponent, ref, useId, watch } from "vue";

import { useI18n } from "../i18n/context";
import HkDatePicker from "./HkDatePicker";
import HkIconButton from "./HkIconButton";
import HkTimePicker from "./HkTimePicker";
import { formatLocalDateTime, parseLocalDateTime } from "./localDateTime";
import "./HkDateTimeField.scss";

export default defineComponent({
  name: "HkDateTimeField",
  props: {
    /** Local `YYYY-MM-DDTHH:mm`; "" means unset (nullable wire contract). */
    modelValue: { type: String, default: "" },
    /** Visible group label; also prefixes each segment's accessible name. */
    label: { type: String, default: undefined },
    disabled: { type: Boolean, default: false },
    /** Show the single field-level clear button while the field holds a value. */
    clearable: { type: Boolean, default: true },
  },
  emits: {
    "update:modelValue": (_value: string) => true,
  },
  setup(props, { emit }) {
    const { t } = useI18n();
    const generatedId = useId();
    const labelId = `hk-dtf-label-${generatedId}`;

    const initial = parseLocalDateTime(props.modelValue);
    const dateDraft = ref(initial?.date ?? "");
    const timeDraft = ref(initial?.time ?? "");
    // Remembers the string we emitted last so the prop echo does not reset a
    // draft that is deliberately in sync (and cannot mask a real host edit).
    let lastEmitted: string | null = null;

    watch(
      () => props.modelValue,
      (value) => {
        if (lastEmitted !== null && value === lastEmitted) {
          lastEmitted = null;
          return;
        }
        lastEmitted = null;
        const parts = parseLocalDateTime(value);
        dateDraft.value = parts?.date ?? "";
        timeDraft.value = parts?.time ?? "";
      },
    );

    function emitModel(value: string): void {
      if (value === props.modelValue) return;
      lastEmitted = value;
      emit("update:modelValue", value);
    }

    function resetDrafts(): void {
      dateDraft.value = "";
      timeDraft.value = "";
    }

    function commitWhenComplete(): void {
      const next = formatLocalDateTime({ date: dateDraft.value, time: timeDraft.value });
      if (next !== "") emitModel(next);
    }

    function onDateUpdate(value: string | null): void {
      if (props.disabled) return;
      if (!value) {
        // The children are pinned to clearable={false}, so this is only a
        // defensive fallback: keep the public contract whole-or-empty.
        resetDrafts();
        emitModel("");
        return;
      }
      dateDraft.value = value;
      commitWhenComplete();
    }

    function onTimeUpdate(value: string): void {
      if (props.disabled) return;
      if (!value) {
        resetDrafts();
        emitModel("");
        return;
      }
      timeDraft.value = value;
      commitWhenComplete();
    }

    function clearField(): void {
      if (props.disabled) return;
      resetDrafts();
      emitModel("");
    }

    const canClear = computed(() =>
      props.clearable
      && !props.disabled
      && (props.modelValue !== "" || dateDraft.value !== "" || timeDraft.value !== ""),
    );

    const groupLabel = computed(() =>
      t("hikari::dateTimeField.pickDateTime", "Pick a date and time"),
    );
    const dateAriaLabel = computed(() => {
      const segment = t("hikari::dateTimeField.date", "Date");
      return props.label ? `${props.label} · ${segment}` : segment;
    });
    const timeAriaLabel = computed(() => {
      const segment = t("hikari::dateTimeField.time", "Time");
      return props.label ? `${props.label} · ${segment}` : segment;
    });

    return () => (
      <div
        class={["hk-dtf", props.disabled ? "is-disabled" : ""].filter(Boolean).join(" ")}
        role="group"
        aria-labelledby={props.label ? labelId : undefined}
        aria-label={props.label ? undefined : groupLabel.value}
      >
        {props.label && (
          <span class="hk-dtf-label" id={labelId}>{props.label}</span>
        )}
        <div class="hk-dtf-row">
          <div class="hk-dtf-date">
            <HkDatePicker
              modelValue={dateDraft.value}
              ariaLabel={dateAriaLabel.value}
              disabled={props.disabled}
              clearable={false}
              onUpdate:modelValue={onDateUpdate}
            />
          </div>
          <div class="hk-dtf-time">
            <HkTimePicker
              modelValue={timeDraft.value}
              label={timeAriaLabel.value}
              hideLabel={true}
              disabled={props.disabled}
              clearable={false}
              onUpdate:modelValue={onTimeUpdate}
            />
          </div>
          {canClear.value && (
            <HkIconButton
              class="hk-dtf-clear"
              size={28}
              variant="ghost"
              aria-label={t("hikari::dateTimeField.clear", "Clear date and time")}
              onClick={clearField}
            >
              {{ icon: () => <X aria-hidden="true" /> }}
            </HkIconButton>
          )}
        </div>
      </div>
    );
  },
});
