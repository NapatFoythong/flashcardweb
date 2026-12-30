"use client";
import { useWorkspace } from "../workspace-provider";
import { streak } from "../../lib/learning.mjs";
export default function ProgressPanel() {
  const { saved, clock, today, stats, due, learned } = useWorkspace();
  return (
    <aside className="context-panel">
      <div className="context-title">
        บันทึกการเรียน <span>記録</span>
      </div>
      <div className="today-stat">
        <span>ทบทวนวันนี้</span>
        <strong>
          {saved.activity[today] ?? 0}
          <small>ครั้ง</small>
        </strong>
        <div className="daily-track">
          <i
            style={{
              width: `${Math.min(100, ((saved.activity[today] ?? 0) / saved.settings.dailyGoal) * 100)}%`,
            }}
          />
        </div>
        <small>เป้าหมาย {saved.settings.dailyGoal} ครั้ง</small>
      </div>
      {[
        ["คำไม่ซ้ำวันนี้", stats.unique + " คำ"],
        ["Quiz ถูกวันนี้", stats.accuracy === null ? "—" : stats.accuracy + "%"],
        [
          "เรียนต่อเนื่อง",
          streak(saved.activity, new Date(clock || Date.now())) + " วัน",
        ],
        ["จำคล่อง (กล่อง ≥ 3)", learned + " คำ"],
        ["ถึงเวลาทบทวน", due + " คำ"],
      ].map(([label, value]) => (
        <div className="stat-row" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
      <div className="study-note">
        <h3>เว้นระยะให้จำได้นานขึ้น</h3>
        <p>
          จำได้: 1, 3, 7, 14, 30 วัน
          <br />
          ยังไม่แม่น: 1 นาที
        </p>
      </div>
    </aside>
  );
}
