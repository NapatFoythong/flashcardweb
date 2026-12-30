"use client";
import { useWorkspace } from "../workspace-provider";
import DisplaySettings from "./display-settings";
import WorkspaceFilters from "./workspace-filters";
import SessionSetup from "./session-setup";
import FlashcardPanel from "./flashcard-panel";
import QuizPanel from "./quiz-panel";
import { shuffled } from "../../lib/learning.mjs";
export default function StudySession() {
  const {
    saved,
    setSaved,
    mode,
    session,
    setSession,
    quizType,
    setQuizType,
    undo,
    setUndo,
    words,
    word,
    finished,
    resetSession,
    undoReview,
    toggle,
    skip,
    sessionIds,
  } = useWorkspace();
  return (
    <>
      <WorkspaceFilters />
      <DisplaySettings
        saved={saved}
        onChange={(next) => {
          setSaved(next);
          setUndo(null);
        }}
      />
      {mode === "quiz" && (
        <label className="quiz-mode">
          รูปแบบ quiz
          <select
            value={quizType}
            onChange={(e) => setQuizType(e.target.value)}
          >
            <option value="choice">เลือกความหมาย 4 ตัวเลือก</option>
            <option value="typing">พิมพ์คำอ่านคานะ</option>
          </select>
        </label>
      )}
      {!session ? (
        <SessionSetup />
      ) : finished ? (
        <div className="session-summary" role="status">
          <span>完</span>
          <h2>จบรอบแล้ว</h2>
          <p>
            จำได้ / ตอบถูก {session.correct} · ยังไม่แม่น {session.wrong} · ข้าม{" "}
            {session.ids.length - session.correct - session.wrong}
          </p>
          <p>คำที่ยังไม่แม่นจะพร้อมทบทวนอีกใน 1 นาที</p>
          <button className="primary" onClick={resetSession}>
            เลือกรอบถัดไป
          </button>
        </div>
      ) : word ? (
        <>
          <div className="card-heading">
            <span>
              {session.kind === "new"
                ? "คำใหม่"
                : session.kind === "due"
                  ? "ทบทวนตามกำหนด"
                  : "ฝึกอิสระ"}
            </span>
            <span>
              {session.cursor + 1} / {session.ids.length}
            </span>
          </div>
          {mode === "study" ? <FlashcardPanel /> : <QuizPanel />}
          <div className="row-actions session-actions">
            <button onClick={() => toggle("bookmarks", word.id)}>
              {saved.bookmarks.includes(word.id) ? "★ เก็บไว้แล้ว" : "☆ เก็บไว้เรียน"}
            </button>
            <button
              onClick={() => {
                toggle("suspended", word.id);
                skip();
              }}
            >
              พักคำนี้
            </button>
            <button onClick={skip}>ข้ามโดยไม่บันทึก →</button>
          </div>
          <div className="study-tools">
            <button
              onClick={() => {
                const remaining = shuffled(session.ids.slice(session.cursor));
                setSession({
                  ...session,
                  ids: [...session.ids.slice(0, session.cursor), ...remaining],
                });
              }}
            >
              ⤨ สลับคำที่เหลือ
            </button>
            <button
              onClick={() => {
                const rest = words
                  .filter(
                    (w) =>
                      sessionIds.has(w.id) &&
                      !session.ids.slice(0, session.cursor).includes(w.id),
                  )
                  .map((w) => w.id);
                setSession({
                  ...session,
                  ids: [...session.ids.slice(0, session.cursor), ...rest],
                });
              }}
            >
              ↺ ลำดับเดิม
            </button>
            <button onClick={resetSession}>จบรอบก่อนกำหนด</button>
          </div>
        </>
      ) : (
        <p>
          ไม่พบคำศัพท์ในรอบนี้ <button onClick={resetSession}>เลือกรอบใหม่</button>
        </p>
      )}
      <div className="undo-bar">
        <button disabled={!undo} onClick={undoReview}>
          ↶ Undo ผลล่าสุด
        </button>
        <small>← ย้อนผล · → ข้าม · Space พลิก</small>
      </div>
    </>
  );
}
