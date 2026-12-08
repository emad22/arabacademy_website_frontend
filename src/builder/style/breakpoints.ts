import { Breakpoint } from "../core/types";

export interface BreakpointConfig {
  key: Breakpoint;
  label: string;
  icon: string;
  maxWidth?: number; // max-width threshold in px
  previewWidth: number | string; // editor canvas width
}

export const BREAKPOINTS: Record<Breakpoint, BreakpointConfig> = {
  desktop: {
    key: "desktop",
    label: "Desktop",
    icon: "Monitor",
    previewWidth: "100%",
  },
  tablet: {
    key: "tablet",
    label: "Tablet",
    icon: "Tablet",
    maxWidth: 1024,
    previewWidth: "820px",
  },
  mobile: {
    key: "mobile",
    label: "Mobile",
    icon: "Smartphone",
    maxWidth: 767,
    previewWidth: "390px",
  },
};

export const BREAKPOINT_KEYS: Breakpoint[] = ["desktop", "tablet", "mobile"];
