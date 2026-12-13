"use client";

import { CTAReveal } from "@/components/motion/MarketingMotion";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ConsentState } from "@/lib/consent/types";
import { useCommonCopy } from "@/components/i18n/CommonCopyProvider";
import styles from "./cookie-preferences.module.css";

interface Category {
  key: keyof Omit<ConsentState, "necessary">;
  label: string;
  description: string;
  required?: false;
}

interface RequiredCategory {
  key: "necessary";
  label: string;
  description: string;
  required: true;
}

function Toggle({
  checked,
  onChange,
  disabled,
  label,
  cookieSuffix,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
  cookieSuffix: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={`${label} ${cookieSuffix}`}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative h-5 w-9 rounded-full border transition-colors duration-200 focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-movrr-text-brand ${
        disabled
          ? "cursor-not-allowed border-movrr-border-soft bg-movrr-bg-soft opacity-50"
          : checked
            ? "border-movrr-bg-primary bg-movrr-bg-primary"
            : "border-movrr-text-brand/55 bg-movrr-bg-soft hover:border-movrr-text-brand"
      }`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full transition-all duration-200 ${
          disabled
            ? "translate-x-0 bg-movrr-text-brand/25"
            : checked
              ? "translate-x-4.5 bg-movrr-bg-canvas"
              : "translate-x-0 bg-movrr-text-brand/70"
        }`}
      />
    </button>
  );
}

interface CookiePreferencesModalProps {
  open: boolean;
  initialState: Omit<ConsentState, "necessary">;
  onSave: (state: Omit<ConsentState, "necessary">) => void;
  onAcceptAll: () => void;
  onClose: () => void;
  onRestoreFocus: () => void;
}

export function CookiePreferencesModal({
  open,
  initialState,
  onSave,
  onAcceptAll,
  onClose,
  onRestoreFocus,
}: CookiePreferencesModalProps) {
  const { copy } = useCommonCopy();
  const categories = copy.consent.categories as (
    | Category
    | RequiredCategory
  )[];
  const [edits, setEdits] = useState<Partial<typeof initialState>>({});
  const draft = { ...initialState, ...edits };

  function toggle(key: keyof typeof draft, value: boolean) {
    setEdits((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className={`${styles.overlay} fixed inset-0 z-80 bg-movrr-bg-backdrop/40 backdrop-blur-sm`} />
        <Dialog.Content
          className={`${styles.panel} fixed bottom-5 left-5 right-5 z-90 flex max-h-[calc(100dvh-2.5rem)] max-w-sm origin-bottom-left flex-col overflow-hidden rounded-2xl border border-movrr-border-soft bg-movrr-bg-canvas shadow-xl sm:left-5 sm:right-auto sm:w-full`}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            setEdits({});
            onRestoreFocus();
          }}
        >
          {/* Header */}
          <div className="flex shrink-0 items-start justify-between border-b border-movrr-border-soft px-6 py-5">
            <div>
              <Dialog.Title asChild>
                <h2 className="text-base font-semibold tracking-[-0.02em] text-movrr-text-brand">
                  {copy.consent.preferencesTitle}
                </h2>
              </Dialog.Title>
              <Dialog.Description asChild>
                <p className="mt-1 text-xs leading-relaxed text-movrr-text-brand/85">
                  {copy.consent.preferencesBody}
                </p>
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={copy.consent.close}
                className="ml-3 shrink-0 rounded-lg p-2 text-movrr-text-brand transition-colors duration-150 hover:bg-movrr-bg-soft focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-movrr-text-brand"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          {/* Category list */}
          <div className="min-h-0 overflow-y-auto overscroll-contain divide-y divide-movrr-border-soft">
            {categories.map((cat) => (
              <div key={cat.key} className="flex items-start gap-5 px-6 py-5">
                <div className="flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-sm font-semibold tracking-[-0.01em] text-movrr-text-brand">
                      {cat.label}
                    </p>
                    {cat.required && (
                      <span className="rounded-full border border-movrr-border-soft px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-widest text-movrr-text-brand/85">
                        {copy.consent.alwaysOn}
                      </span>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-movrr-text-brand/85">
                    {cat.description}
                  </p>
                </div>
                <div className="mt-0.5 shrink-0">
                  {cat.required ? (
                    <Toggle
                      checked={true}
                      onChange={() => {}}
                      disabled={true}
                      label={cat.label}
                      cookieSuffix={copy.consent.cookieSuffix}
                    />
                  ) : (
                    <Toggle
                      checked={draft[cat.key as keyof typeof draft]}
                      onChange={(v) =>
                        toggle(cat.key as keyof typeof draft, v)
                      }
                      label={cat.label}
                      cookieSuffix={copy.consent.cookieSuffix}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Footer actions */}
          <div className="flex shrink-0 flex-col gap-2 border-t border-movrr-border-soft px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              onClick={() => onSave(draft)}
              className="w-full rounded-xl border border-movrr-border-soft bg-movrr-bg-canvas px-5 py-2.5 text-sm font-semibold text-movrr-text-brand transition-colors duration-150 hover:bg-movrr-bg-soft sm:w-auto"
            >
              <CTAReveal>{copy.consent.save}</CTAReveal>
            </button>
            <button
              onClick={onAcceptAll}
              className="w-full rounded-xl bg-movrr-bg-primary px-5 py-2.5 text-sm font-semibold text-movrr-text-inverse transition-opacity duration-150 hover:opacity-85 sm:w-auto"
            >
              <CTAReveal>{copy.consent.acceptAll}</CTAReveal>
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
