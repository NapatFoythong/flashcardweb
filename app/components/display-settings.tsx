"use client";
import type { Saved } from "../../lib/model";
export default function DisplaySettings({
  saved,
  onChange,
}: {
  saved: Saved;
  onChange: (s: Saved) => void;
}) {
  return (
    <div className="display-settings">
      {(
        [
          ["showReading", "แสดงคำอ่าน / furigana"],
          ["showRomaji", "แสดง romaji"],
        ] as const
      ).map(([key, label]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={saved.settings[key]}
            onChange={(e) =>
              onChange({
                ...saved,
                settings: { ...saved.settings, [key]: e.target.checked },
              })
            }
          />
          {label}
        </label>
      ))}
    </div>
  );
}
