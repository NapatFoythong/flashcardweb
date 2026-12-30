"use client";
import { useWorkspace } from "../workspace-provider";
import { n5KanjiDeck, n5KanjiNotice } from "../../data/n5-kanji";
export default function WorkspaceFilters() {
  const {
    scope,
    tag,
    setTag,
    search,
    setSearch,
    setPage,
    deck,
    tags,
    filtered,
    resetSession,
  } = useWorkspace();
  return (
    <>
      <div className="filters">
        <label className="search">
          <span>⌕</span>
          <input
            placeholder="ค้นหาคำศัพท์ คำอ่าน ความหมาย…"
            aria-label="ค้นหาคำศัพท์"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
              resetSession();
            }}
          />
        </label>
        <select
          aria-label="กรอง tag"
          value={tag}
          onChange={(e) => {
            setTag(e.target.value);
            setPage(0);
            resetSession();
          }}
        >
          <option value="">ทุก tag</option>
          {tags.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="session-bar">
        <span>
          {deck?.name ??
            (scope === "bookmarks"
              ? "เก็บไว้เรียน"
              : scope === "suspended"
                ? "พักคำไว้"
                : "คลังคำศัพท์")}{" "}
          · {filtered.length} คำ
        </span>
      </div>
      {scope === n5KanjiDeck.id && (
        <p className="import-help">{n5KanjiNotice}</p>
      )}
    </>
  );
}
