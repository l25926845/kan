import { t } from "@lingui/core/macro";
import { useRef, useState } from "react";
import { HiOutlinePhoto } from "react-icons/hi2";

import Button from "~/components/Button";
import {
  accentThemes,
  clearLogo,
  getAccentTheme,
  getLogoImage,
  getLogoText,
  setAccentTheme,
  setLogoText,
} from "~/utils/appearance";
import type { AccentTheme } from "~/utils/appearance";

const themeLabels: Record<AccentTheme, string> = {
  indigo: "靛紫",
  emerald: "翡翠",
  amber: "琥珀",
  rose: "玫瑰",
};

const themeSwatches: Record<AccentTheme, string> = {
  indigo: "rgb(99 102 241)",
  emerald: "rgb(16 185 129)",
  amber: "rgb(217 119 6)",
  rose: "rgb(225 29 72)",
};

function compressImage(file: File, maxSize = 160): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode failed"));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("canvas failed"));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function AppearanceSettings() {
  const [theme, setTheme] = useState<AccentTheme>(() => getAccentTheme());
  const [logoText, setLogoTextState] = useState<string | null>(() =>
    getLogoText(),
  );
  const [logoImage, setLogoImageState] = useState<string | null>(() =>
    getLogoImage(),
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleThemeChange = (next: AccentTheme) => {
    setTheme(next);
    setAccentTheme(next);
  };

  const handleTextSave = () => {
    const trimmed = logoText?.trim();
    if (trimmed) setLogoText(trimmed);
    else setLogoText("");
  };

  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    event.target.value = "";
    if (!files) return;
    const file = files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    try {
      const dataUrl = await compressImage(file);
      setLogoImageState(dataUrl);
      setLogoText("");
    } catch {
      // ignore invalid files
    }
  };

  const handleClearLogo = () => {
    clearLogo();
    setLogoTextState(null);
    setLogoImageState(null);
  };

  return (
    <div className="mb-8 border-t border-light-300 dark:border-dark-300">
      <h2 className="mt-8 mb-4 text-[14px] font-bold text-neutral-900 dark:text-dark-1000">
        {t`Appearance`}
      </h2>

      <div className="mb-8">
        <h3 className="mb-3 text-sm font-semibold text-neutral-700 dark:text-dark-900">
          {t`Color theme`}
        </h3>
        <div className="flex flex-wrap gap-3">
          {accentThemes.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => handleThemeChange(option)}
              title={themeLabels[option]}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                theme === option
                  ? "border-accent-500 bg-accent-50 font-medium text-accent-700 dark:border-accent-500 dark:bg-accent-500/10 dark:text-accent-200"
                  : "border-light-300 text-neutral-600 hover:border-light-400 dark:border-dark-600 dark:text-dark-800 dark:hover:border-dark-500"
              }`}
            >
              <span
                className="h-4 w-4 rounded-full"
                style={{ backgroundColor: themeSwatches[option] }}
              />
              {themeLabels[option]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-neutral-700 dark:text-dark-900">
          {t`Logo`}
        </h3>
        <div className="mb-4 flex items-center gap-3 rounded-md border border-light-300 bg-light-50 px-4 py-3 dark:border-dark-600 dark:bg-dark-200">
          {logoImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- localStorage data URL, not a remote image
            <img
              src={logoImage}
              alt={t`Logo preview`}
              className="h-8 w-auto max-w-[120px] object-contain"
            />
          ) : (
            <span className="text-gradient text-[17px] font-extrabold tracking-tight">
              {logoText || "kan.bn"}
            </span>
          )}
          <span className="text-xs text-light-900 dark:text-dark-900">
            {t`Sidebar logo preview`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageChange}
          />
          <Button
            variant="secondary"
            iconLeft={<HiOutlinePhoto className="h-4 w-4" />}
            onClick={() => fileInputRef.current?.click()}
          >
            {t`Upload image logo`}
          </Button>
          <div className="flex w-64 items-center gap-2">
            <input
              type="text"
              value={logoText ?? ""}
              onChange={(event) => setLogoTextState(event.target.value)}
              placeholder={t`Logo text`}
              className="w-full rounded-md border border-light-300 bg-light-50 px-3 py-2 text-sm focus:outline-hidden dark:border-dark-600 dark:bg-dark-300"
            />
            <Button size="sm" onClick={handleTextSave}>
              {t`Save text`}
            </Button>
          </div>
          {(logoText || logoImage) && (
            <Button variant="ghost" onClick={handleClearLogo}>
              {t`Reset logo`}
            </Button>
          )}
        </div>
        <p className="mt-2 text-xs text-light-900 dark:text-dark-900">
          {t`Images are stored only in this browser (localStorage); text replaces the default "kan.bn".`}
        </p>
      </div>
    </div>
  );
}
