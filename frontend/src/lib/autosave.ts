export type AutosaveState = "idle" | "saving" | "saved" | "error";

export function normalizeAutosaveText(
  value: string | null | undefined
): string | null {
  if (!value) return null;
  return value.trim() ? value : null;
}

export function appendNoteSnippet(
  current: string,
  snippet: string,
  options?: { trailingNewline?: boolean; skipIfPresent?: boolean }
): string {
  const trimmed = current.trimEnd();
  if (options?.skipIfPresent && trimmed.includes(snippet)) {
    return current;
  }
  const prefix = trimmed ? `${trimmed}\n\n` : "";
  return `${prefix}${snippet}${options?.trailingNewline ? "\n" : ""}`;
}

export interface AutosaveController {
  notifyChange: (nextValue: string) => void;
  flush: () => Promise<boolean>;
  dispose: () => void;
}

export function createAutosaveController(options: {
  initialValue: string | null;
  debounceMs?: number;
  onSave: (normalized: string | null) => Promise<boolean>;
  onStateChange?: (state: AutosaveState) => void;
}): AutosaveController {
  const debounceMs = options.debounceMs ?? 750;
  let latestRaw = options.initialValue ?? "";
  let lastSavedNormalized = normalizeAutosaveText(options.initialValue);
  let timer: ReturnType<typeof setTimeout> | null = null;
  let inFlight: Promise<boolean> | null = null;
  let disposed = false;

  const emitState = (state: AutosaveState) => {
    if (!disposed) {
      options.onStateChange?.(state);
    }
  };

  const clearPendingTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const flush = async (): Promise<boolean> => {
    clearPendingTimer();

    while (inFlight) {
      await inFlight;
    }

    const target = normalizeAutosaveText(latestRaw);
    if (target === lastSavedNormalized) {
      return true;
    }

    emitState("saving");
    const run = options
      .onSave(target)
      .then((ok) => {
        if (ok) {
          lastSavedNormalized = target;
          emitState("saved");
        } else {
          emitState("error");
        }
        return ok;
      })
      .catch(() => {
        emitState("error");
        return false;
      });

    inFlight = run;
    try {
      return await run;
    } finally {
      if (inFlight === run) {
        inFlight = null;
      }
    }
  };

  return {
    notifyChange(nextValue: string) {
      latestRaw = nextValue;
      clearPendingTimer();

      if (normalizeAutosaveText(nextValue) === lastSavedNormalized) {
        emitState("idle");
        return;
      }

      emitState("saving");
      timer = setTimeout(() => {
        timer = null;
        void flush();
      }, debounceMs);
    },
    flush,
    dispose() {
      const hasUnsaved =
        normalizeAutosaveText(latestRaw) !== lastSavedNormalized;
      disposed = true;
      clearPendingTimer();
      if (hasUnsaved) {
        void options.onSave(normalizeAutosaveText(latestRaw)).catch(() => false);
      }
    },
  };
}
