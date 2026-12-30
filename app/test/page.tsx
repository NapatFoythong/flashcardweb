import type { Metadata } from "next";
import StudySession from "../components/study-session";
export const metadata: Metadata = { title: "แบบทดสอบ — Kotoba" };
export default function TestPage() {
  return <StudySession />;
}
