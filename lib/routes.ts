export type Mode = "study" | "quiz" | "library" | "stats";
export const modePaths: Record<Mode, string> = {
  study: "/study",
  quiz: "/test",
  library: "/library",
  stats: "/stats",
};
export const navigationItems = [
  { mode: "study", href: "/study", label: "ทบทวนคำศัพท์" },
  { mode: "quiz", href: "/test", label: "แบบทดสอบ" },
  { mode: "library", href: "/library", label: "คลังคำศัพท์" },
  { mode: "stats", href: "/stats", label: "สถิติ / ตั้งค่า" },
] as const;
export function modeFromPath(pathname: string): Mode {
  return (
    navigationItems.find((item) => item.href === pathname)?.mode ?? "study"
  );
}
