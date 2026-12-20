---
name: style-consistency
description: >-
  Use this skill when the user asks to check, audit, or polish UI and stylistic
  consistency across Worrywort components (button heights, chip alignment,
  spacing, MUI v9 conventions, color tokens, or interactive polish).
---

# Worrywort UI & Stylistic Consistency Review

Follow this checklist when reviewing or updating Worrywort's UI styling so pages stay visually cohesive across mobile and desktop.

## 1. Button & Interactive Chip Hierarchy

Verify controls follow the two-tier sizing system defined in `frontend/src/theme/theme.ts`:

- **Primary CTA (`44px`, `variant="contained"`):** Reserved for one clear primary completion/submission action per card or view (e.g., `Resolve Worry`, `Let It Go`, `Save Schedule`, `Start Worry Period`). Avoid placing two solid `contained` primary buttons in competing sections of the same flow—use `variant="outlined"` for secondary/nested form actions like `Add Sub-Worry` or `Save Notes`.
- **Secondary Actions & Selector Chips (`36px`):**
  - Inline action buttons use `size="small"` (inherits `minHeight: 36`, `px: 16px` from `MuiButton.styleOverrides.sizeSmall` in `theme.ts`) rather than ad-hoc `minHeight` overrides.
  - Interactive selector `Chip`s (e.g., `Actionable`, `Hypothetical`, schedule pills, defer toggles) match the `36px` pill height (`height: 36, borderRadius: 999, px: 0.75`).
  - Keep compact read-only status badges clearly distinct (`height: 18–20px`, `fontSize: "0.68–0.7rem"`) so they don't look like tappable controls.

## 2. MUI v9 & Theme Token Hygiene

Check components under `frontend/src/components/` for consistency with `theme.ts`:

- **Border radius:** Because `theme.shape.borderRadius` is `16`, inner boxes, alerts, and rows should use explicit pixel strings (`borderRadius: "10px"` or `"12px"`) rather than numeric multipliers like `borderRadius: 3` (`48px`).
- **MUI v9 prop placement:** Put `alignItems`, `justifyContent`, `flexWrap`, `gap`, and `fontWeight` inside `sx={{ ... }}` (with `useFlexGap` on wrapping `Stack`s) rather than direct props.
- **Inputs & pickers:** Use `slotProps` (`input`, `htmlInput`, `inputLabel`) instead of `InputProps`/`inputProps`, and use `DatePickerField` instead of native `<input type="date">`.
- **Tooltips:** Pass `aria-label` (not `title`) on buttons inside `<Tooltip>` to avoid MUI child `title` warnings.

## 3. Palette & CBT Terminology Consistency

- **Color roles:**
  - Primary maroon (`#7A1C33` / `#520E20`) with soft rose surfaces (`#FAF6F7`, `#F6E5E9`, `#EFE3E6`) for primary & actionable flows.
  - Muted plum (`#4A3B5C`, `#F5F3F8`, `#EFEAF4`, `#DFD8EA`) for `Hypothetical / Out of my control` cognitive reflection UI.
  - Muted rose-taupe (`#F6F0F2`, `#EFE6E9`) for in-progress parent worries broken into sub-worries.
  - Calm sage (`#F4F8F5`, `#C7DFCD`) for resolved worry cards.
- **Terminology:** Use `Resolve Worry` / `Resolved` (actionable), `Let It Go` (hypothetical), `Faded on its own` (`resolution_type: "faded"`), and `Reworry` (reopening), keeping `"complete"` only for the session timer.

## 4. Interaction Polish

- Instant toggles (category chips, schedule chips) should update optimistically with error rollback rather than toggling a page-wide `busy` flag that flashes unrelated controls disabled.
- Check mobile viewport wrapping (`xs` vs `sm`) so primary action buttons and timer controls stay tidy without awkward single-button line wraps or overlapping elements.

## 5. Audit & Verification Flow

1. Inspect affected components side-by-side (`read_file` / `grep`) and report any visual inconsistencies or proposed tier changes before making broad styling sweeps.
2. After applying approved changes, run `npm run lint && npm run build` (and `npm test` if logic changed) inside `frontend/`.
