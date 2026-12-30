"use client";
import { useWorkspace } from "../workspace-provider";
import WordDetail from "../word-detail";
import { readingCorrect } from "../../lib/study.mjs";
export default function QuizPanel() {
  const {
    saved,
    quizType,
    typed,
    setTyped,
    answer,
    setAnswer,
    chosen,
    setChosen,
    options,
    word,
    review,
  } = useWorkspace();
  if (!word) return null;
  return (
    <div className="quiz">
      <div className="quiz-word">
        <span className="word-type">
          {(word.types ?? [word.type]).join(" / ")}
        </span>
        <div lang="ja" className="kanji">
          {word.k}
        </div>
        {quizType === "choice" && saved.settings.showReading && (
          <p lang="ja">{word.r}</p>
        )}
        {word.example && <p lang="ja">{word.example.ja}</p>}
      </div>
      {quizType === "typing" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAnswer(readingCorrect(word, typed));
          }}
        >
          <label>
            พิมพ์คำอ่านฮิรางานะหรือคาตาคานะ
            <input
              autoComplete="off"
              aria-label="พิมพ์คำอ่าน"
              value={typed}
              disabled={answer !== null}
              onChange={(e) => setTyped(e.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={!typed.trim() || answer !== null}
          >
            ตรวจคำตอบ
          </button>
        </form>
      ) : options.length < 4 ? (
        <p className="notice">ความหมายที่ไม่ซ้ำยังไม่พอ 4 ตัวเลือก ลองโหมดพิมพ์คำอ่าน</p>
      ) : (
        <div className="answers">
          {options.map((option, i) => (
            <button
              key={option}
              disabled={answer !== null}
              className={
                answer !== null
                  ? option === word.m
                    ? "correct"
                    : chosen === option
                      ? "incorrect"
                      : ""
                  : ""
              }
              onClick={() => {
                setChosen(option);
                setAnswer(option === word.m);
              }}
            >
              <span>{i + 1}</span>
              {option}
            </button>
          ))}
        </div>
      )}
      {answer !== null && (
        <div className="quiz-feedback">
          <p role="status">
            {answer
              ? "ถูกต้อง!"
              : "ยังไม่ถูก — คำตอบ: " + (quizType === "typing" ? word.r : word.m)}
          </p>
          <WordDetail
            word={word}
            reading={true}
            romaji={saved.settings.showRomaji}
          />
          <button className="primary" onClick={() => review(answer)}>
            บันทึกและไปคำถัดไป →
          </button>
        </div>
      )}
    </div>
  );
}
