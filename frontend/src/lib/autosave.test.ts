import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  appendNoteSnippet,
  createAutosaveController,
  normalizeAutosaveText,
} from "./autosave";

describe("autosave helpers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("normalizes whitespace-only strings to null and preserves content", () => {
    expect(normalizeAutosaveText("")).toBeNull();
    expect(normalizeAutosaveText("   \n ")).toBeNull();
    expect(normalizeAutosaveText("Talk to advisor")).toBe("Talk to advisor");
  });

  it("appends snippets cleanly with optional duplicate skipping", () => {
    expect(appendNoteSnippet("", "First line", { trailingNewline: true })).toBe(
      "First line\n"
    );
    expect(appendNoteSnippet("Existing", "Added")).toBe("Existing\n\nAdded");
    expect(
      appendNoteSnippet("Already has prompt", "prompt", { skipIfPresent: true })
    ).toBe("Already has prompt");
  });

  it("debounces edits and skips redundant blur flushes after saving", async () => {
    const onSave = vi.fn().mockResolvedValue(true);
    const states: string[] = [];
    const controller = createAutosaveController({
      initialValue: null,
      debounceMs: 700,
      onSave,
      onStateChange: (s) => states.push(s),
    });

    controller.notifyChange("H");
    vi.advanceTimersByTime(400);
    controller.notifyChange("Hello");
    expect(onSave).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(700);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith("Hello");
    expect(states[states.length - 1]).toBe("saved");

    // Flushing again on blur without changes should not issue another save
    await expect(controller.flush()).resolves.toBe(true);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("serializes edits made while a previous save is still in flight", async () => {
    let resolveFirst!: (ok: boolean) => void;
    const onSave = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<boolean>((resolve) => {
            resolveFirst = resolve;
          })
      )
      .mockResolvedValueOnce(true);

    const controller = createAutosaveController({
      initialValue: null,
      debounceMs: 500,
      onSave,
    });

    controller.notifyChange("First draft");
    const firstFlush = controller.flush();

    controller.notifyChange("Updated while saving");
    const secondFlush = controller.flush();

    expect(onSave).toHaveBeenCalledTimes(1);
    resolveFirst(true);

    await firstFlush;
    await secondFlush;

    expect(onSave).toHaveBeenCalledTimes(2);
    expect(onSave).toHaveBeenNthCalledWith(1, "First draft");
    expect(onSave).toHaveBeenNthCalledWith(2, "Updated while saving");
  });

  it("flushes pending unsaved text on dispose", () => {
    const onSave = vi.fn().mockResolvedValue(true);
    const controller = createAutosaveController({
      initialValue: "Initial",
      debounceMs: 700,
      onSave,
    });

    controller.notifyChange("Unsaved edit");
    controller.dispose();

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith("Unsaved edit");
  });
});
