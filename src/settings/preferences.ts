export type DiwaTheme = "obsidian" | "midnight" | "light";
export type EditorFontSize = "compact" | "comfortable";
export type AppLanguage = "en" | "tl" | "es" | "ja" | "id";
export type SettingsTabId =
  | "appearance"
  | "guro"
  | "guide"
  | "quests"
  | "libraries"
  | "spec"
  | "ir"
  | "deploy";

export interface DiwaPreferences {
  theme: DiwaTheme;
  appLanguage: AppLanguage;
  showWorkspaceInspector: boolean;
  editorFontSize: EditorFontSize;
  lastSettingsTab: SettingsTabId;
}

export const PREFERENCES_STORAGE_KEY = "diwa_studio_preferences_v1";

export const DEFAULT_PREFERENCES: DiwaPreferences = {
  theme: "obsidian",
  appLanguage: "en",
  showWorkspaceInspector: false,
  editorFontSize: "compact",
  lastSettingsTab: "appearance",
};

const VALID_THEMES = new Set<DiwaTheme>(["obsidian", "midnight", "light"]);
const VALID_LANGUAGES = new Set<AppLanguage>(["en", "tl", "es", "ja", "id"]);
const VALID_FONT_SIZES = new Set<EditorFontSize>(["compact", "comfortable"]);
const VALID_TABS = new Set<SettingsTabId>([
  "appearance",
  "guro",
  "guide",
  "quests",
  "libraries",
  "spec",
  "ir",
  "deploy",
]);

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function sanitizePreferences(raw: unknown): DiwaPreferences {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PREFERENCES };
  }
  const obj = raw as Record<string, unknown>;
  return {
    theme: VALID_THEMES.has(obj.theme as DiwaTheme)
      ? (obj.theme as DiwaTheme)
      : DEFAULT_PREFERENCES.theme,
    appLanguage: VALID_LANGUAGES.has(obj.appLanguage as AppLanguage)
      ? (obj.appLanguage as AppLanguage)
      : DEFAULT_PREFERENCES.appLanguage,
    showWorkspaceInspector:
      typeof obj.showWorkspaceInspector === "boolean"
        ? obj.showWorkspaceInspector
        : DEFAULT_PREFERENCES.showWorkspaceInspector,
    editorFontSize: VALID_FONT_SIZES.has(obj.editorFontSize as EditorFontSize)
      ? (obj.editorFontSize as EditorFontSize)
      : DEFAULT_PREFERENCES.editorFontSize,
    lastSettingsTab: VALID_TABS.has(obj.lastSettingsTab as SettingsTabId)
      ? (obj.lastSettingsTab as SettingsTabId)
      : DEFAULT_PREFERENCES.lastSettingsTab,
  };
}

export function loadPreferences(storage?: StorageLike | null): DiwaPreferences {
  const store =
    storage !== undefined
      ? storage
      : typeof window !== "undefined"
        ? window.localStorage
        : null;
  if (!store) return { ...DEFAULT_PREFERENCES };
  try {
    const raw = store.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    return sanitizePreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(
  prefs: DiwaPreferences,
  storage?: StorageLike | null
): void {
  const store =
    storage !== undefined
      ? storage
      : typeof window !== "undefined"
        ? window.localStorage
        : null;
  if (!store) return;
  try {
    store.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyThemeToDocument(theme: DiwaTheme): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  if (theme === "light") {
    root.classList.remove("dark");
  } else {
    root.classList.add("dark");
  }
}

export function applyLanguageToDocument(lang: AppLanguage): void {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
}

export interface LanguageOption {
  id: AppLanguage;
  nativeName: string;
  englishName: string;
}

export const APP_LANGUAGE_OPTIONS: LanguageOption[] = [
  { id: "en", nativeName: "English", englishName: "English" },
  { id: "tl", nativeName: "Tagalog", englishName: "Tagalog" },
  { id: "es", nativeName: "Español", englishName: "Spanish" },
  { id: "ja", nativeName: "日本語", englishName: "Japanese" },
  { id: "id", nativeName: "Bahasa", englishName: "Indonesian" },
];

export interface ThemeMeta {
  id: DiwaTheme;
  name: string;
  subtitle: string;
  swatches: [string, string, string];
}

export const THEME_OPTIONS: ThemeMeta[] = [
  {
    id: "obsidian",
    name: "Obsidian Dark",
    subtitle: "Deep carbon canvas with warm amber focus accents.",
    swatches: ["#0B0E14", "#10151F", "#FBBF24"],
  },
  {
    id: "midnight",
    name: "Midnight Slate",
    subtitle: "Cool slate surfaces paired with crisp sky-blue accents.",
    swatches: ["#0F172A", "#162036", "#38BDF8"],
  },
  {
    id: "light",
    name: "Daylight Light",
    subtitle: "High-contrast off-white workspace for daylight coding.",
    swatches: ["#F8FAFC", "#FFFFFF", "#D97706"],
  },
];
