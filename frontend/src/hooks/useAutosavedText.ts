"use client";

import * as React from "react";
import {
  appendNoteSnippet,
  type AutosaveController,
  type AutosaveState,
  createAutosaveController,
} from "@/lib/autosave";

export function useAutosavedText({
  initialValue,
  onSave,
  debounceMs = 750,
}: {
  initialValue: string | null;
  onSave: (normalizedValue: string | null) => Promise<boolean>;
  debounceMs?: number;
}) {
  const [value, setValueState] = React.useState(initialValue ?? "");
  const [saveState, setSaveState] = React.useState<AutosaveState>("idle");

  const onSaveRef = React.useRef(onSave);
  React.useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  const initialRef = React.useRef(initialValue);
  const controllerRef = React.useRef<AutosaveController | null>(null);

  React.useEffect(() => {
    const controller = createAutosaveController({
      initialValue: initialRef.current,
      debounceMs,
      onSave: (normalized) => onSaveRef.current(normalized),
      onStateChange: setSaveState,
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [debounceMs]);

  const setValue = React.useCallback((nextValue: string) => {
    setValueState(nextValue);
    controllerRef.current?.notifyChange(nextValue);
  }, []);

  const append = React.useCallback(
    (
      snippet: string,
      options?: { trailingNewline?: boolean; skipIfPresent?: boolean }
    ) => {
      setValueState((prev) => {
        const next = appendNoteSnippet(prev, snippet, options);
        if (next !== prev) {
          controllerRef.current?.notifyChange(next);
        }
        return next;
      });
    },
    []
  );

  const flush = React.useCallback(async () => {
    if (!controllerRef.current) return true;
    return controllerRef.current.flush();
  }, []);

  return {
    value,
    saveState,
    setValue,
    append,
    flush,
  };
}
