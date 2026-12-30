import type { Metadata } from "next";
import "./globals.css";
import WorkspaceProvider from "./workspace-provider";
export const metadata: Metadata = {
  title: "Kotoba — สมุดคำศัพท์ญี่ปุ่น",
  description: "ฝึกคำศัพท์ญี่ปุ่น จัด deck ของคุณ และทบทวนทุกวัน",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body>
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}
