"use client";
import { useState } from "react";
export default function DailyGoal({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  const [raw, setRaw] = useState(String(value));
  const valid =
    raw.trim() !== "" && Number.isSafeInteger(Number(raw)) && Number(raw) >= 1;
  return (
    <label>
      เป้าหมายทบทวนรายวัน
      <input
        type="number"
        min="1"
        step="1"
        inputMode="numeric"
        value={raw}
        aria-invalid={!valid}
        onChange={(e) => {
          setRaw(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() !== "" && Number.isSafeInteger(n) && n >= 1)
            onChange(n);
        }}
      />
      {!valid && <small role="alert">กรอกจำนวนเต็มตั้งแต่ 1 ขึ้นไป</small>}
    </label>
  );
}
