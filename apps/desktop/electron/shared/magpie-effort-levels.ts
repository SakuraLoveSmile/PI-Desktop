// The gateway spells the disabled stop "none"; Pi displays it as "off".
export const MAGPIE_ACTIVE_EFFORTS = ["minimal", "low", "medium", "high", "xhigh", "max", "ultra"] as const;
export const MAGPIE_EFFORT_LEVELS = ["off", ...MAGPIE_ACTIVE_EFFORTS] as const;
