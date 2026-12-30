"use client";
import SessionCount from "../session-count";
import { useWorkspace } from "../workspace-provider";
export default function SessionSetup() {
  const { mode, saved, setSaved, filtered, countValid, setCountValid, begin } =
    useWorkspace();
  const count =
    saved.settings.sessionSize === "all"
      ? "ทั้งหมด"
      : `${saved.settings.sessionSize} คำ`;
  return (
    <div className="session-start">
      <h2>{mode === "quiz" ? "ตั้งค่าแบบทดสอบ" : "เลือกรอบเรียน"}</h2>
      <p>
        {mode === "quiz"
          ? "เลือกจำนวนคำ แล้วเริ่มทดสอบจาก deck และตัวกรองปัจจุบัน รวมได้ทั้งคำใหม่และคำที่เคยเรียน"
          : "ใช้คำใน deck และตัวกรองปัจจุบัน คำที่พักไว้จะไม่เข้ารอบ"}
      </p>
      <SessionCount
        value={saved.settings.sessionSize}
        onChange={(sessionSize) =>
          setSaved((p) => ({ ...p, settings: { ...p.settings, sessionSize } }))
        }
        onValidityChange={setCountValid}
      />
      <div className="start-actions">
        {mode === "quiz" ? (
          <>
            <button
              className="primary"
              disabled={!countValid || !filtered.length}
              onClick={() => begin("practice")}
            >
              เริ่มแบบทดสอบ · {count}
            </button>
            <details>
              <summary>เลือกเฉพาะคำใหม่ / คำที่ถึงเวลาทบทวน</summary>
              <div className="start-actions">
                <button disabled={!countValid} onClick={() => begin("new")}>
                  ทดสอบเฉพาะคำใหม่
                </button>
                <button disabled={!countValid} onClick={() => begin("due")}>
                  ทดสอบคำที่ถึงเวลา
                </button>
              </div>
            </details>
          </>
        ) : (
          <>
            <button
              className="primary"
              disabled={!countValid}
              onClick={() => begin("new")}
            >
              เรียนคำใหม่ · {count}
            </button>
            <button disabled={!countValid} onClick={() => begin("due")}>
              ทบทวนคำที่ถึงเวลา
            </button>
            <button disabled={!countValid} onClick={() => begin("practice")}>
              ฝึกอิสระ · {count}
            </button>
          </>
        )}
      </div>
      <p className="import-help">
        พิมพ์จำนวนคำได้เอง หรือเลือกทั้งหมด หากมีคำที่เรียนได้น้อยกว่าจำนวนที่เลือก จะใช้เท่าที่มี
        โดยไม่นับคำที่พักไว้
      </p>
    </div>
  );
}
