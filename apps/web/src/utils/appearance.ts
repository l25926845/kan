// Appearance preferences persisted in localStorage: accent color theme and
// the custom sidebar logo (text or image). Applied to <html data-accent>
// on mount so there is no flash of the default theme.

export type AccentTheme = "indigo" | "emerald" | "amber" | "rose";

export const accentThemes: AccentTheme[] = [
  "indigo",
  "emerald",
  "amber",
  "rose",
];

const ACCENT_KEY = "kan-accent-theme";
const LOGO_TEXT_KEY = "kan-logo-text";
const LOGO_IMAGE_KEY = "kan-logo-image";

const read = (key: string): string | null => {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage unavailable — preference is a convenience only.
  }
};

export const getAccentTheme = (): AccentTheme =>
  (read(ACCENT_KEY) as AccentTheme | null) ?? "indigo";

export const setAccentTheme = (theme: AccentTheme) => {
  write(ACCENT_KEY, theme);
  applyAccentTheme();
};

export const applyAccentTheme = () => {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-accent", getAccentTheme());
};

export const getLogoText = (): string | null => read(LOGO_TEXT_KEY);

export const setLogoText = (text: string) => write(LOGO_TEXT_KEY, text);

export const getLogoImage = (): string | null => read(LOGO_IMAGE_KEY);

export const setLogoImage = (dataUrl: string) => write(LOGO_IMAGE_KEY, dataUrl);

export const clearLogo = () => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LOGO_TEXT_KEY);
    window.localStorage.removeItem(LOGO_IMAGE_KEY);
  } catch {
    // ignore
  }
};
