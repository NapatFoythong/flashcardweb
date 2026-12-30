"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import builtinData from "../../data/words.json";
import { enrich, verbWords } from "../../data/enrichment";
import { n5Kanji, n5KanjiDeck } from "../../data/n5-kanji";
import { emptyState, type Saved, type Word } from "../../lib/model";
import { dayKey } from "../../lib/learning.mjs";
import {
  loadState,
  recordReview,
  startSession,
  smartOptions,
  statistics,
} from "../../lib/study.mjs";
import { validateWordExtras } from "../../lib/word-schema.mjs";
import { readSaved, writeSaved } from "../../lib/storage";
import type { ImportedWord } from "../vocabulary-import";
import { modePaths, type Mode } from "../../lib/routes";
const builtin = [
  ...(builtinData as Word[]).map(enrich),
  ...verbWords,
  ...n5Kanji,
];
type Session = {
  ids: string[];
  cursor: number;
  correct: number;
  wrong: number;
  kind: string;
};
type Undo = { data: Saved; session: Session | null };
export function useWorkspaceController(mode: Mode) {
  const router = useRouter();

  const [saved, setSaved] = useState<Saved>(emptyState);
  const [ready, setReady] = useState(false),
    [saveOK, setSaveOK] = useState(true);
  const [engine, setEngine] = useState<"IndexedDB" | "localStorage">(
    "IndexedDB",
  );
  const [scope, setScope] = useState("all");
  const [tag, setTag] = useState(""),
    [search, setSearch] = useState("");
  const [session, setSession] = useState<Session | null>(null),
    [flipped, setFlipped] = useState(false);
  const [quizType, setQuizType] = useState("choice"),
    [typed, setTyped] = useState(""),
    [answer, setAnswer] = useState<boolean | null>(null);
  const [chosen, setChosen] = useState(""),
    [options, setOptions] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]),
    [deckName, setDeckName] = useState("");
  const [editor, setEditor] = useState<{ word: Word | null } | null>(null),
    [detail, setDetail] = useState<Word | null>(null);
  const [notice, setNotice] = useState(""),
    [undo, setUndo] = useState<Undo | null>(null),
    [clock, setClock] = useState(0);
  const [textSize, setTextSize] = useState("18"),
    [page, setPage] = useState(0);
  const [countValid, setCountValid] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const saveQueue = useRef(Promise.resolve());
  const reviewing = useRef(false);
  useEffect(() => {
    let live = true;
    readSaved()
      .then(({ data, engine }) => {
        if (!live) return;
        setEngine(engine);
        if (data)
          setSaved(
            loadState(
              data,
              builtin.map((w) => w.id),
            ) as Saved,
          );
      })
      .catch(() => {
        if (live) {
          setSaveOK(false);
          setNotice("อ่านข้อมูลเดิมไม่ได้ การบันทึกถูกพักไว้ กรุณา Import ไฟล์สำรอง");
        }
      })
      .finally(() => {
        if (live) setReady(true);
      });
    try {
      const size = localStorage.getItem("kotoba-text-size");
      if (size && ["16", "18", "20"].includes(size)) setTextSize(size);
    } catch {}
    setClock(Date.now());
    const timer = setInterval(() => setClock(Date.now()), 15000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    document.documentElement.style.fontSize = `${textSize}px`;
  }, [textSize]);
  useEffect(() => {
    if (!ready || !saveOK) return;
    saveQueue.current = saveQueue.current
      .then(() => writeSaved(saved, engine))
      .catch(() => {
        setSaveOK(false);
        setNotice("บันทึกไม่ได้ กรุณา Export สำรองก่อนปิดแอป");
      });
  }, [saved, ready, saveOK, engine]);
  const words = useMemo(() => [...builtin, ...saved.words], [saved.words]);
  const byId = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);
  const deck = [n5KanjiDeck, ...saved.decks].find((d) => d.id === scope);
  const tags = useMemo(
    () => [...new Set(words.flatMap((w) => w.tags))].sort(),
    [words],
  );
  const filtered = useMemo(
    () =>
      words.filter(
        (w) =>
          (scope === "all" ||
            (scope === "user" && w.source === "user") ||
            (scope === "bookmarks" && saved.bookmarks.includes(w.id)) ||
            (scope === "suspended" && saved.suspended.includes(w.id)) ||
            deck?.wordIds.includes(w.id)) &&
          (!tag || w.tags.includes(tag)) &&
          [
            w.k,
            w.r,
            w.romaji,
            w.m,
            ...w.tags,
            ...(w.kanjiReadings?.on ?? []),
            ...(w.kanjiReadings?.kun ?? []),
            ...(w.senses ?? []).flatMap((s) => s.glosses),
          ]
            .join(" ")
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
      ),
    [words, scope, deck, tag, search, saved.bookmarks, saved.suspended],
  );
  const word = session ? byId.get(session.ids[session.cursor]) : undefined;
  const today = dayKey(new Date(clock || Date.now()));
  const stats = useMemo(() => statistics(saved, today), [saved, today]);
  const due = words.filter(
    (w) =>
      !saved.suspended.includes(w.id) &&
      saved.progress[w.id] &&
      saved.progress[w.id].due <= clock,
  ).length;
  const learned = words.filter(
    (w) => (saved.progress[w.id]?.box ?? 0) >= 3,
  ).length;
  const finished = !!session && session.cursor >= session.ids.length;
  useEffect(() => {
    setAnswer(null);
    setChosen("");
    setTyped("");
    setFlipped(false);
    reviewing.current = false;
    if (word) setOptions(smartOptions(word, words));
  }, [word?.id, mode, session?.cursor, words, quizType]);
  function resetSession() {
    setSession(null);
    setUndo(null);
    setFlipped(false);
    setAnswer(null);
  }
  function changeMode(next: Mode) {
    resetSession();
    setDetail(null);
    setNotice("");
    router.push(modePaths[next]);
  }
  function begin(kind: string) {
    if (!countValid) return;
    const ids = startSession(filtered, saved, kind, Date.now());
    setSession({ ids, cursor: 0, correct: 0, wrong: 0, kind });
    setUndo(null);
    setNotice(
      ids.length
        ? ""
        : "ไม่มีคำในรอบนี้: อาจยังไม่ถึงเวลาทบทวน หรือไม่มีคำที่เรียนได้ตามตัวกรอง",
    );
  }
  function review(correct: boolean) {
    if (!word || !session || reviewing.current) return;
    reviewing.current = true;
    setUndo({ data: saved, session });
    setSaved(
      recordReview(
        saved,
        word.id,
        correct,
        mode === "quiz" ? "quiz" : "study",
        crypto.randomUUID(),
      ) as Saved,
    );
    setSession({
      ...session,
      cursor: session.cursor + 1,
      correct: session.correct + Number(correct),
      wrong: session.wrong + Number(!correct),
    });
  }
  function undoReview() {
    if (!undo) return;
    setSaved(undo.data);
    setSession(undo.session);
    setUndo(null);
    setNotice("ย้อนผลล่าสุดแล้ว");
    reviewing.current = false;
  }
  function toggle(key: "bookmarks" | "suspended", id: string) {
    setUndo(null);
    setSaved((p) => ({
      ...p,
      [key]: p[key].includes(id)
        ? p[key].filter((x) => x !== id)
        : [...p[key], id],
    }));
  }
  function skip() {
    if (!session) return;
    setSession({ ...session, cursor: session.cursor + 1 });
  }
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (
        editor ||
        detail ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (e.target as HTMLElement).closest(
          "input,textarea,select,button,summary",
        )
      )
        return;
      if (e.code === "Space" && mode === "study" && word) {
        e.preventDefault();
        setFlipped((v) => !v);
      }
      if (e.key === "ArrowRight" && word) {
        e.preventDefault();
        skip();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        undoReview();
      }
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  });
  function saveWord(w: Word) {
    try {
      validateWordExtras(w);
      if (!w.k || !w.r || !w.m)
        throw new Error("กรุณากรอกคำศัพท์ คำอ่าน และความหมาย");
      if (
        !saved.words.some((x) => x.id === w.id) &&
        saved.words.length >= 10000
      )
        throw new Error("คลังเต็ม 10,000 คำ");
      setSaved((p) => ({
        ...p,
        words: p.words.some((x) => x.id === w.id)
          ? p.words.map((x) => (x.id === w.id ? w : x))
          : [...p.words, w],
      }));
      setEditor(null);
      setUndo(null);
      setNotice("บันทึกคำศัพท์แล้ว");
    } catch (e) {
      setNotice((e as Error).message);
    }
  }
  function deleteWord(id: string) {
    if (!confirm("ลบคำนี้ออกจากคลังและทุก deck?")) return;
    setSaved((p) => {
      const progress = { ...p.progress };
      delete progress[id];
      return {
        ...p,
        words: p.words.filter((w) => w.id !== id),
        decks: p.decks.map((d) => ({
          ...d,
          wordIds: d.wordIds.filter((x) => x !== id),
        })),
        progress,
        events: p.events.filter((e) => e.wordId !== id),
        bookmarks: p.bookmarks.filter((x) => x !== id),
        suspended: p.suspended.filter((x) => x !== id),
      };
    });
    setSelected((s) => s.filter((x) => x !== id));
    setUndo(null);
  }
  function createDeck() {
    if (!selected.length || !deckName.trim()) return;
    if (saved.decks.length >= 1000) {
      setNotice("จำนวน deck เต็ม");
      return;
    }
    setSaved((p) => ({
      ...p,
      decks: [
        ...p.decks,
        {
          id: `deck-${crypto.randomUUID()}`,
          name: deckName.trim(),
          wordIds: selected,
        },
      ],
    }));
    setDeckName("");
    setSelected([]);
    setUndo(null);
    setNotice("บันทึก deck แล้ว");
  }
  function importWords(incoming: ImportedWord[], name: string) {
    if (name && saved.decks.length >= 1000) {
      setNotice("จำนวน deck เต็ม กรุณาเว้นชื่อ deck ว่าง");
      return false;
    }
    const added: Word[] = incoming.map((w) => ({
      ...w,
      id: `user-${crypto.randomUUID()}`,
      source: "user",
    }));
    if (saved.words.length + added.length > 10000) return false;
    try {
      loadState(
        { ...saved, words: [...saved.words, ...added] },
        builtin.map((w) => w.id),
      );
    } catch (e) {
      setNotice((e as Error).message);
      return false;
    }
    const d = name
      ? {
          id: `deck-${crypto.randomUUID()}`,
          name,
          wordIds: added.map((w) => w.id),
        }
      : null;
    setSaved((p) => ({
      ...p,
      words: [...p.words, ...added],
      decks: d ? [...p.decks, d] : p.decks,
    }));
    setScope(d?.id ?? "user");
    setSearch("");
    setTag("");
    setPage(0);
    setUndo(null);
    setNotice(`เพิ่ม ${added.length} คำแล้ว`);
    return true;
  }
  function exportBackup() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(saved, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `kotoba-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function importBackup(file?: File) {
    try {
      if (!file) return;
      if (file.size > 50 * 1024 * 1024)
        throw new Error("ไฟล์สำรองต้องไม่เกิน 50 MB");
      const data = loadState(
        JSON.parse(await file.text()),
        builtin.map((w) => w.id),
      ) as Saved;
      if (
        !confirm(
          `กู้คืน ${data.words.length} คำและ ${data.decks.length} deck? ข้อมูลและสถิติปัจจุบันจะถูกแทนที่`,
        )
      )
        return;
      setSaved(data);
      setSaveOK(true);
      resetSession();
      setScope("all");
      setTag("");
      setSearch("");
      setSelected([]);
      setNotice("กู้คืนข้อมูลแล้ว");
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  const sessionIds = new Set(session?.ids ?? []);

  useEffect(() => {
    resetSession();
    setDetail(null);
    setNotice("");
  }, [mode]);
  return {
    saved,
    setSaved,
    ready,
    saveOK,
    engine,
    mode,
    scope,
    setScope,
    tag,
    setTag,
    search,
    setSearch,
    session,
    setSession,
    flipped,
    setFlipped,
    quizType,
    setQuizType,
    typed,
    setTyped,
    answer,
    setAnswer,
    chosen,
    setChosen,
    options,
    selected,
    setSelected,
    deckName,
    setDeckName,
    editor,
    setEditor,
    detail,
    setDetail,
    notice,
    setNotice,
    undo,
    setUndo,
    clock,
    textSize,
    setTextSize,
    page,
    setPage,
    countValid,
    setCountValid,
    fileRef,
    words,
    byId,
    deck,
    tags,
    filtered,
    word,
    today,
    stats,
    due,
    learned,
    finished,
    resetSession,
    changeMode,
    begin,
    review,
    undoReview,
    toggle,
    skip,
    saveWord,
    deleteWord,
    createDeck,
    importWords,
    exportBackup,
    importBackup,
    sessionIds,
  };
}
