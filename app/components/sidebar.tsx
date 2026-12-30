"use client";
import { useWorkspace } from "../workspace-provider";
import Link from "next/link";
import { navigationItems } from "../../lib/routes";
import { n5KanjiDeck } from "../../data/n5-kanji";
export default function Sidebar() {
  const {
    saved,
    ready,
    mode,
    scope,
    setScope,
    setPage,
    fileRef,
    resetSession,
    changeMode,
    exportBackup,
    importBackup,
  } = useWorkspace();
  return (
    <aside className="sidebar">
      <Link className="brand" href="/study">
        <span className="brand-seal">言</span>
        <span>
          KOTOBA<small>สมุดคำศัพท์ญี่ปุ่น</small>
        </span>
      </Link>
      <div className="side-label">YOUR WORKSPACE</div>
      <nav aria-label="โหมด">
        {navigationItems.map((item) => (
          <Link
            className={`nav-item ${mode === item.mode ? "active" : ""}`}
            key={item.href}
            href={item.href}
            prefetch={false}
            aria-current={mode === item.mode ? "page" : undefined}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="side-label">
        MY DECKS{" "}
        <button onClick={() => changeMode("library")} aria-label="สร้าง deck">
          ＋
        </button>
      </div>
      <div className="deck-list">
        {[
          { id: "all", name: "คำศัพท์ทั้งหมด" },
          { id: "user", name: "คำที่เพิ่มเอง" },
          { id: "bookmarks", name: "★ เก็บไว้เรียน" },
          { id: "suspended", name: "พักคำไว้" },
          n5KanjiDeck,
          ...saved.decks,
        ].map((d) => (
          <button
            className={`deck-item ${scope === d.id ? "chosen" : ""}`}
            key={d.id}
            onClick={() => {
              setScope(d.id);
              setPage(0);
              resetSession();
            }}
          >
            {d.name}
          </button>
        ))}
      </div>
      <div className="sidebar-bottom">
        <p>
          ทีละคำ ทุกวัน<small>Little by little, every day.</small>
        </p>
      </div>
      <div className="backup">
        <button onClick={exportBackup} disabled={!ready}>
          ↗ Export JSON
        </button>
        <button onClick={() => fileRef.current?.click()} disabled={!ready}>
          ↙ Import JSON
        </button>
        <input
          hidden
          ref={fileRef}
          type="file"
          accept=".json"
          onChange={(e) => void importBackup(e.target.files?.[0])}
        />
      </div>
    </aside>
  );
}
