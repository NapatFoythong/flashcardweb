"use client";
import { useWorkspace } from "../workspace-provider";
import WordDetail from "../word-detail";
import StudyRating from "../study-rating";
export default function FlashcardPanel() {
  const { saved, flipped, setFlipped, word, review } = useWorkspace();
  if (!word) return null;
  return (
    <>
      <button
        className={`flashcard ${flipped ? "flipped" : ""}`}
        aria-label="พลิกการ์ด"
        aria-pressed={flipped}
        onClick={() => setFlipped((v) => !v)}
      >
        <span className="card-inner">
          <span className="card-face card-front" aria-hidden={flipped}>
            <span className="card-corner">{word.type}</span>
            <span className="card-seal">学</span>
            <span lang="ja" className="kanji">
              {word.k}
            </span>
            <span className="card-tags">{word.tags.join(" / ")}</span>
            <span className="flip-hint">คลิก / Space เพื่อดูคำตอบ</span>
          </span>
          <span className="card-face card-back" aria-hidden={!flipped}>
            {saved.settings.showReading && (
              <span className="reading" lang="ja">
                {word.r}
              </span>
            )}
            {saved.settings.showRomaji && (
              <span className="romaji">{word.romaji}</span>
            )}
            <span className="meaning">{word.m}</span>
            <span className="flip-hint">คลิกเพื่อกลับด้านคำศัพท์</span>
          </span>
        </span>
      </button>
      <StudyRating
        flipped={flipped}
        onFlip={() => setFlipped((v) => !v)}
        onReview={review}
      />
      {flipped && (
        <WordDetail
          word={word}
          reading={saved.settings.showReading}
          romaji={saved.settings.showRomaji}
        />
      )}
    </>
  );
}
