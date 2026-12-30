"use client";
import { useEffect, useRef } from "react";
import type { Saved, Word } from "../../lib/model";
import WordDetail from "../word-detail";
export default function DetailDialog({
  word,
  saved,
  close,
}: {
  word: Word;
  saved: Saved;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    ref.current?.showModal();
    return () => previous?.focus();
  }, []);
  return (
    <dialog ref={ref} className="word-dialog" onCancel={close}>
      <div className="dialog-title">
        <h2 lang="ja">{word.k}</h2>
        <button aria-label="ปิด" onClick={close}>
          ×
        </button>
      </div>
      <WordDetail
        word={word}
        reading={saved.settings.showReading}
        romaji={saved.settings.showRomaji}
      />
    </dialog>
  );
}
