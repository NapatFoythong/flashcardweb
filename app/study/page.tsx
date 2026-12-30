import type { Metadata } from "next";
import StudySession from "../components/study-session";
export const metadata: Metadata = { title: "ทบทวนคำศัพท์ — Kotoba" };
export default function StudyPage() {
  return <StudySession />;
}
