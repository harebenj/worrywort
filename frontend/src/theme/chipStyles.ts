export const SELECTOR_CHIP_SX = {
  height: 36,
  borderRadius: 999,
  px: 0.75,
} as const;

export const READONLY_BADGE_SX = {
  height: 20,
  fontSize: "0.7rem",
  fontWeight: 600,
} as const;

export const SAGE_BADGE_SX = {
  ...READONLY_BADGE_SX,
  bgcolor: "#E3EFE6",
  color: "#1E4D2B",
} as const;

export const ROSE_BADGE_SX = {
  ...READONLY_BADGE_SX,
  bgcolor: "#F6E5E9",
  color: "#520E20",
} as const;

export const PLUM_BADGE_SX = {
  ...READONLY_BADGE_SX,
  bgcolor: "#EFEAF4",
  color: "#4A3B5C",
} as const;

export const IN_PROGRESS_BADGE_SX = {
  ...READONLY_BADGE_SX,
  bgcolor: "#EADCE0",
  color: "#520E20",
} as const;
