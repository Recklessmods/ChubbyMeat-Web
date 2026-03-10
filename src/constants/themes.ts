export const THEME_OPTIONS = ['light', 'dark'] as const;

export type ThemeOption = typeof THEME_OPTIONS[number];

export const THEME_LABELS: Record<ThemeOption, string> = {
  light: 'Light',
  dark: 'Dark',
};
