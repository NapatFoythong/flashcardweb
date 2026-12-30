"use client";
import { useWorkspace } from "../workspace-provider";
import type { ReactNode } from "react";
import Sidebar from "./sidebar";
import ProgressPanel from "./progress-panel";
import WordEditor from "../word-editor";
import DetailDialog from "./detail-dialog";
export default function AppShell({ children }: { children: ReactNode }) {
  const {
    saved,
    ready,
    saveOK,
    engine,
    mode,
    editor,
    setEditor,
    detail,
    setDetail,
    notice,
    setNotice,
    textSize,
    setTextSize,
    saveWord,
  } = useWorkspace();
  return (
    <div className="app-shell">
      <Sidebar />
      <main>
        <header className="topbar">
          <span>
            学習室 /{" "}
            {mode === "library"
              ? "คลังคำศัพท์"
              : mode === "stats"
                ? "สถิติ / ตั้งค่า"
                : mode === "quiz"
                  ? "แบบทดสอบ"
                  : "ทบทวนคำศัพท์"}
          </span>
          <div className="topbar-tools">
            <label className="text-size-control">
              ขนาดข้อความ
              <select
                value={textSize}
                onChange={(e) => {
                  setTextSize(e.target.value);
                  try {
                    localStorage.setItem("kotoba-text-size", e.target.value);
                  } catch {}
                }}
              >
                <option value="16">ปกติ</option>
                <option value="18">ใหญ่</option>
                <option value="20">ใหญ่มาก</option>
              </select>
            </label>
            <span className="save-state">
              <i />
              {!ready
                ? "กำลังโหลด…"
                : saveOK
                  ? `บันทึกในเครื่อง · ${engine}`
                  : "บันทึกถูกพักไว้"}
            </span>
          </div>
        </header>
        <div className="main-inner">
          <div className="page-title">
            <div>
              <div className="eyebrow">YOUR EVERYDAY JAPANESE PRACTICE</div>
              <h1>
                {mode === "library"
                  ? "คลังคำศัพท์"
                  : mode === "stats"
                    ? "ความก้าวหน้าของคุณ"
                    : mode === "quiz"
                      ? "ลองทดสอบตัวเอง"
                      : "วันนี้ มาเรียนคำไหนดี"}
                <span className="title-dot">。</span>
              </h1>
              <p>
                {mode === "stats"
                  ? "สถิติแยกคำไม่ซ้ำ ผล quiz และเป้าหมายที่ปรับได้"
                  : "เรียนคำใหม่ ทบทวนคำเดิม และฝึกใช้ในบริบท"}
              </p>
            </div>
            <button
              className="primary"
              disabled={!ready}
              onClick={() => setEditor({ word: null })}
            >
              ＋ เพิ่มคำศัพท์
            </button>
          </div>
          {notice && (
            <div className="notice" role="status">
              {notice}
              <button aria-label="ปิดข้อความ" onClick={() => setNotice("")}>
                ×
              </button>
            </div>
          )}
          {!ready ? (
            <p>กำลังอ่านข้อมูลการเรียน…</p>
          ) : (
            <div className="workspace-grid">
              <section className="workspace">{children}</section>
              <ProgressPanel />
            </div>
          )}
          <footer>
            <span>KOTOBA · YOUR EVERYDAY JAPANESE PRACTICE</span>
            <span>一日一歩 — วันละก้าว</span>
          </footer>
        </div>
      </main>
      {editor && (
        <WordEditor
          word={editor.word}
          onSave={saveWord}
          onClose={() => setEditor(null)}
        />
      )}
      {detail && (
        <DetailDialog
          word={detail}
          saved={saved}
          close={() => setDetail(null)}
        />
      )}
    </div>
  );
}
