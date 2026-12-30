"use client";
import { useWorkspace } from "../workspace-provider";
import SessionCount from "../session-count";
import DisplaySettings from "./display-settings";
import DailyGoal from "./daily-goal";
import { dayKey } from "../../lib/learning.mjs";
import { statistics } from "../../lib/study.mjs";
export default function StatsView() {
  const { saved, setSaved, setDetail, setUndo, clock, byId, stats } =
    useWorkspace();
  return (
    <>
      <h2>เป้าหมายและการแสดงผล</h2>
      <div className="settings-grid">
        <DailyGoal
          value={saved.settings.dailyGoal}
          onChange={(dailyGoal) => {
            setSaved((p) => ({ ...p, settings: { ...p.settings, dailyGoal } }));
            setUndo(null);
          }}
        />
        <SessionCount
          value={saved.settings.sessionSize}
          onChange={(sessionSize) => {
            setSaved((p) => ({
              ...p,
              settings: { ...p.settings, sessionSize },
            }));
            setUndo(null);
          }}
        />
      </div>
      <p className="import-help">
        เป้าหมายรายวันใช้ติดตามความก้าวหน้า จำนวนคำต่อรอบเลือกได้เอง ไม่มีโควตาคำใหม่ต่อวัน
      </p>
      <DisplaySettings
        saved={saved}
        onChange={(next) => {
          setSaved(next);
          setUndo(null);
        }}
      />
      <h2>คำที่ตอบผิด / ยังไม่แม่นบ่อย</h2>
      {!stats.wrong.length ? (
        <p>ยังไม่มีคำที่ตอบผิด</p>
      ) : (
        <ul className="mistake-list">
          {stats.wrong.map(([id, count]: [string, number]) => (
            <li key={id}>
              <button onClick={() => setDetail(byId.get(id) ?? null)}>
                {byId.get(id)?.k}
              </button>
              <span>{count} ครั้ง</span>
            </li>
          ))}
        </ul>
      )}
      <h2>ประวัติ 7 วัน</h2>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>วันที่</th>
              <th>ทบทวน</th>
              <th>คำไม่ซ้ำ</th>
              <th>Quiz ถูก</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 7 }, (_, i) => {
              const date = new Date(clock || Date.now());
              date.setDate(date.getDate() - i);
              const key = dayKey(date),
                s = statistics(saved, key);
              return (
                <tr key={key}>
                  <td>{key}</td>
                  <td>{saved.activity[key] ?? 0} ครั้ง</td>
                  <td>{s.unique} คำ</td>
                  <td>{s.accuracy === null ? "—" : s.accuracy + "%"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="import-help">
        สถิติคำไม่ซ้ำและ quiz เริ่มนับจากรุ่นนี้ จำนวนครั้งและ streak เดิมยังคงอยู่
      </p>
    </>
  );
}
