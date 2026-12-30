"use client";
import { useWorkspace } from "../workspace-provider";
import VocabularyImport from "../vocabulary-import";
import WorkspaceFilters from "./workspace-filters";
export default function LibraryView() {
  const {
    saved,
    setSaved,
    setScope,
    selected,
    setSelected,
    deckName,
    setDeckName,
    setEditor,
    setDetail,
    setUndo,
    page,
    setPage,
    words,
    deck,
    filtered,
    toggle,
    deleteWord,
    createDeck,
    importWords,
  } = useWorkspace();
  return (
    <>
      <WorkspaceFilters />
      <VocabularyImport
        existing={words}
        capacity={10000 - saved.words.length}
        onImport={importWords}
      />
      <form
        className="deck-form"
        onSubmit={(e) => {
          e.preventDefault();
          createDeck();
        }}
      >
        <span>เลือก {selected.length} คำ</span>
        <input
          aria-label="ชื่อ deck"
          placeholder="ชื่อ deck"
          maxLength={80}
          value={deckName}
          onChange={(e) => setDeckName(e.target.value)}
        />
        <button
          disabled={!selected.length || !deckName.trim()}
          className="primary"
        >
          สร้าง deck
        </button>
      </form>
      {deck && !("locked" in deck) && (
        <div className="deck-actions">
          <button
            onClick={() => {
              setSelected([...deck.wordIds]);
              setDeckName(deck.name);
            }}
          >
            เลือกคำใน deck นี้
          </button>
          <button
            disabled={!selected.length}
            onClick={() => {
              setSaved((p) => ({
                ...p,
                decks: p.decks.map((d) =>
                  d.id === deck.id
                    ? {
                        ...d,
                        wordIds: [...selected],
                        name: deckName.trim() || d.name,
                      }
                    : d,
                ),
              }));
              setUndo(null);
            }}
          >
            อัปเดต deck ด้วยคำที่เลือก
          </button>
          <button
            className="danger"
            onClick={() => {
              if (confirm("ลบ deck นี้? คำยังคงอยู่ในคลัง")) {
                setSaved((p) => ({
                  ...p,
                  decks: p.decks.filter((d) => d.id !== deck.id),
                }));
                setScope("all");
                setUndo(null);
              }
            }}
          >
            ลบ deck
          </button>
        </div>
      )}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label="เลือกทั้งหมดตามตัวกรอง"
                  checked={
                    !!filtered.length &&
                    filtered.every((w) => selected.includes(w.id))
                  }
                  onChange={(e) =>
                    setSelected((s) =>
                      e.target.checked
                        ? [...new Set([...s, ...filtered.map((w) => w.id)])]
                        : s.filter((id) => !filtered.some((w) => w.id === id)),
                    )
                  }
                />
              </th>
              <th>คำศัพท์ / คำอ่าน</th>
              <th>ความหมาย / ชนิด</th>
              <th>จัดการ</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(page * 50, page * 50 + 50).map((w) => (
              <tr key={w.id}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`เลือก ${w.k}`}
                    checked={selected.includes(w.id)}
                    onChange={(e) =>
                      setSelected((s) =>
                        e.target.checked
                          ? [...s, w.id]
                          : s.filter((id) => id !== w.id),
                      )
                    }
                  />
                </td>
                <td>
                  <button className="text-button" onClick={() => setDetail(w)}>
                    <strong lang="ja">{w.k}</strong>
                  </button>
                  {saved.settings.showReading && <small lang="ja">{w.r}</small>}
                  {saved.settings.showRomaji && <small>{w.romaji}</small>}
                </td>
                <td>
                  {w.m}
                  <small>
                    {(w.types ?? [w.type]).join(" / ")} · {w.tags.join(" · ")}
                  </small>
                </td>
                <td>
                  <div className="row-actions">
                    <button
                      onClick={() => toggle("bookmarks", w.id)}
                      aria-label={`เก็บไว้เรียน ${w.k}`}
                      aria-pressed={saved.bookmarks.includes(w.id)}
                    >
                      {saved.bookmarks.includes(w.id) ? "★" : "☆"}
                    </button>
                    <button onClick={() => toggle("suspended", w.id)}>
                      {saved.suspended.includes(w.id) ? "นำกลับมาเรียน" : "พักคำ"}
                    </button>
                    {w.source === "user" && (
                      <>
                        <button onClick={() => setEditor({ word: w })}>
                          แก้ไข
                        </button>
                        <button
                          className="danger"
                          onClick={() => deleteWord(w.id)}
                        >
                          ลบ
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!filtered.length && <p>ไม่พบคำศัพท์ตามตัวกรอง</p>}
      <div className="pagination">
        <button disabled={!page} onClick={() => setPage((p) => p - 1)}>
          ← ก่อนหน้า
        </button>
        <span>
          หน้า {page + 1} / {Math.max(1, Math.ceil(filtered.length / 50))}
        </span>
        <button
          disabled={(page + 1) * 50 >= filtered.length}
          onClick={() => setPage((p) => p + 1)}
        >
          ถัดไป →
        </button>
      </div>
    </>
  );
}
