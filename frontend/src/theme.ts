// Apri Facile — Sistema di design "Soft Utility" (sobrio, minimalista)
export const colors = {
  appBg: "#F9F9F8",
  surface: "#FFFFFF",
  elevated: "#F4F4F2",
  textPrimary: "#111111",
  textSecondary: "#666666",
  textTertiary: "#999999",
  primary: "#1A1A1A",
  primaryText: "#FFFFFF",
  border: "#E5E5E5",
  danger: "#DC2626",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export type FileCategory =
  | "pdf"
  | "word"
  | "excel"
  | "ppt"
  | "image"
  | "audio"
  | "video"
  | "text"
  | "altro";

type FileTypeMeta = {
  label: string;
  icon: keyof typeof import("@expo/vector-icons/Feather").glyphMap;
  color: string;
  bg: string;
};

export const fileTypes: Record<FileCategory, FileTypeMeta> = {
  pdf: { label: "PDF", icon: "file-text", color: "#DC2626", bg: "#FEF2F2" },
  word: { label: "Word", icon: "file-text", color: "#2563EB", bg: "#EFF6FF" },
  excel: { label: "Excel", icon: "grid", color: "#16A34A", bg: "#F0FDF4" },
  ppt: { label: "Slide", icon: "monitor", color: "#EA580C", bg: "#FFF7ED" },
  image: { label: "Immagine", icon: "image", color: "#7C3AED", bg: "#F5F3FF" },
  audio: { label: "Audio", icon: "music", color: "#0891B2", bg: "#ECFEFF" },
  video: { label: "Video", icon: "film", color: "#DB2777", bg: "#FDF2F8" },
  text: { label: "Testo", icon: "file-text", color: "#475569", bg: "#F1F5F9" },
  altro: { label: "File", icon: "file", color: "#64748B", bg: "#F1F5F9" },
};
