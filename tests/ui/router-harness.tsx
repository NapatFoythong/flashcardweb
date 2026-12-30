import { useEffect, useMemo, useState } from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import WorkspaceProvider from "../../app/workspace-provider";
import StudyPage from "../../app/study/page";
import TestPage from "../../app/test/page";
import LibraryPage from "../../app/library/page";
import StatsPage from "../../app/stats/page";

// DOM-level router simulation. Production navigation uses Next Link and App Router.
export default function RouterHarness({
  initialPath = "/study",
}: {
  initialPath?: string;
}) {
  const [path, setPath] = useState(initialPath);
  const [, setHistory] = useState({ entries: [initialPath], index: 0 });
  const router = useMemo(
    () => ({
      bfcacheId: "test-router",
      push(href: string) {
        window.history.pushState(null, "", href);
        setPath(href);
        setHistory((h) => ({
          entries: [...h.entries.slice(0, h.index + 1), href],
          index: h.index + 1,
        }));
      },
      replace(href: string) {
        window.history.replaceState(null, "", href);
        setPath(href);
      },
      back() {
        setHistory((h) => {
          const index = Math.max(0, h.index - 1);
          setPath(h.entries[index]);
          window.history.replaceState(null, "", h.entries[index]);
          return { ...h, index };
        });
      },
      forward() {
        setHistory((h) => {
          const index = Math.min(h.entries.length - 1, h.index + 1);
          setPath(h.entries[index]);
          window.history.replaceState(null, "", h.entries[index]);
          return { ...h, index };
        });
      },
      refresh() {},
      prefetch: async () => {},
    }),
    [],
  );
  useEffect(() => {
    window.history.replaceState(null, "", initialPath);
  }, [initialPath]);
  const page =
    path === "/test" ? (
      <TestPage />
    ) : path === "/library" ? (
      <LibraryPage />
    ) : path === "/stats" ? (
      <StatsPage />
    ) : (
      <StudyPage />
    );
  return (
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={path}>
        <div
          onClickCapture={(e) => {
            const link = (e.target as HTMLElement).closest("a");
            if (
              link?.getAttribute("href")?.startsWith("/") &&
              !e.ctrlKey &&
              !e.metaKey
            ) {
              e.preventDefault();
              e.stopPropagation();
              router.push(link.getAttribute("href")!);
            }
          }}
        >
          <WorkspaceProvider>{page}</WorkspaceProvider>
          <button aria-label="ทดสอบย้อนกลับ" onClick={router.back}>
            Back
          </button>
          <button aria-label="ทดสอบไปข้างหน้า" onClick={router.forward}>
            Forward
          </button>
        </div>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  );
}
