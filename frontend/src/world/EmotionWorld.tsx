import { useEffect, useRef, useState } from "react";
import { Icon } from "../ui";
import { mountScene } from "./scene";
import "./world.css";

const islands = ["启程岛", "微光岛", "晴风岛"];
const landmarks = ["记忆树", "记忆核心", "情绪树"];
const feelings = [
  { name: "开心", color: "#ffbf36", phrase: "I'm great" },
  { name: "焦虑", color: "#ff864c", phrase: "I'm good, I'm not good enough" },
  { name: "平静", color: "#4ddbbb", phrase: "I'm at peace" },
  { name: "忧伤", color: "#609deb", phrase: "It's okay to feel sad" },
  { name: "愤怒", color: "#f85574", phrase: "I need a moment" },
  { name: "期待", color: "#c38aff", phrase: "I'm looking forward to it" },
];
type Memory = {
  id: string;
  islandId: number;
  one: string;
  summary: string;
  date: string;
  created: string;
  moods: string;
};
type Props = { storageKey: string; dateKey: (today: Date) => string };
type Panel = "write" | "island" | "tree" | "core" | "mood" | "read";
const feelingOf = (m?: Memory) =>
  feelings.find((f) => f.name === m?.moods?.split(/[,，]/)[0]?.trim());
function readData(key: string) {
  const raw = localStorage.getItem(key);
  const data = raw === null ? { entries: [], draft: null } : JSON.parse(raw);
  if (!Array.isArray(data?.entries)) throw Error("无法读取现有日记");
  return data;
}
function memories(key: string): Memory[] {
  return readData(key).entries.filter(
    (e: Memory) => Number.isInteger(e?.islandId) && islands[e.islandId],
  );
}
function Ball({ record }: { record: Memory }) {
  return (
    <span
      className="memory-ball"
      style={{ backgroundColor: feelingOf(record)?.color || "#aca1c8" }}
    />
  );
}

export default function EmotionWorld({ storageKey, dateKey }: Props) {
  const [records, setRecords] = useState<Memory[]>([]);
  const [issue, setIssue] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState(0);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [openId, setOpenId] = useState("");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [date, setDate] = useState(() => dateKey(new Date()));
  const [mood, setMood] = useState("");
  const [fallback, setFallback] = useState(false);
  const sceneRoot = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof mountScene> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const current = records.find((m) => m.id === openId);
  const latest = records.at(-1);
  const tone = feelingOf(latest);
  const names = islands.map((name, i) => records.find((m) => m.islandId === i)?.one || name);
  const local = records.filter((m) => m.islandId === selected);
  function selectTarget(target: string) {
    if (target.startsWith("ball:")) {
      setOpenId(target.slice(5));
      setPanel("read");
    } else if (target.startsWith("island:")) {
      setSelected(Number(target.slice(7)));
      setPanel("island");
    } else setPanel(target as Panel);
  }
  useEffect(() => {
    function sync() {
      try {
        setRecords(memories(storageKey));
        setIssue("");
      } catch {
        setIssue("无法读取本机日记，请检查浏览器的存储权限。");
      }
    }
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, [storageKey]);
  useEffect(() => {
    try {
      view.current = mountScene(sceneRoot.current!, selectTarget, () => setFallback(true));
    } catch {
      setFallback(true);
    }
    return () => {
      view.current?.dispose();
      view.current = null;
    };
  }, []);
  useEffect(() => {
    view.current?.update(
      records.map((m) => ({
        id: m.id,
        island: m.islandId,
        color: feelingOf(m)?.color || "#aca1c8",
      })),
    );
  }, [records]);
  useEffect(() => {
    if (panel) {
      if (!dialog.current?.open) dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
  }, [panel]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  async function save() {
    if (!title.trim() || !text.trim() || !mood || !date) {
      setIssue("请填写标题、日期、心情和日记内容。");
      return;
    }
    if (saving) return;
    setSaving(true);
    const now = new Date().toISOString();
    const append = () => {
      const data = readData(storageKey);
      data.entries.push({
        id: crypto.randomUUID(),
        date,
        created: now,
        updated: now,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        islandId: selected,
        one: title.trim(),
        summary: text.trim(),
        moods: mood,
        status: "complete",
        version: 1,
        text: "",
        question: "",
        answer: "",
        happy: "",
        hard: "",
        rating: "",
        candidates: [],
      });
      localStorage.setItem(storageKey, JSON.stringify(data));
    };
    try {
      if (navigator.locks) await navigator.locks.request(storageKey, append);
      else append();
    } catch {
      setIssue("保存失败，内容已保留。请检查浏览器存储空间或权限。");
      return;
    } finally {
      setSaving(false);
    }
    setRecords(memories(storageKey));
    setTitle("");
    setText("");
    setMood("");
    setDate(dateKey(new Date()));
    setIssue("");
    setPanel(null);
    view.current?.home();
    setNotice("已生成「" + mood + "」记忆球，日记已保存到此浏览器");
  }
  function list(items: Memory[]) {
    return (
      <div className="memory-list">
        {items.map((m) => (
          <button key={m.id} onClick={() => selectTarget("ball:" + m.id)}>
            <Ball record={m} />
            <span>
              <b>{m.one || m.summary}</b>
              <small>
                {m.date} · {m.moods || "未填写情绪"}
              </small>
            </span>
            <Icon name="right" />
          </button>
        ))}
      </div>
    );
  }
  const newest = [...records].reverse();
  const chronological = [...newest].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <main className="world">
      <header>
        <a className="glass round" aria-label="返回回顾" href="./?tab=review">
          <Icon name="left" />
        </a>
        <h1>情绪群岛</h1>
        <button className="glass archive" onClick={() => setPanel("core")}>
          <Icon name="book" />
          我的记忆 <span>{records.length}</span>
        </button>
      </header>
      <div className={"world-stage" + (fallback ? " flat" : "")} ref={sceneRoot}>
        {names.map((name, i) => (
          <button
            className="island-tag"
            key={i}
            data-anchor={"island:" + i}
            onClick={() => selectTarget("island:" + i)}
          >
            <span>{name}</span>
            <Icon name="right" className="size-4" />
          </button>
        ))}
        {["tree", "core", "mood"].map((target, i) => (
          <button
            className="tree-tag"
            key={target}
            data-anchor={target}
            onClick={() => selectTarget(target)}
          >
            {landmarks[i]}
          </button>
        ))}
      </div>
      {!fallback && (
        <aside className="glass camera" aria-label="视角控制">
          <button aria-label="放大" onClick={() => view.current?.zoom(0.16)}>
            ＋
          </button>
          <button aria-label="缩小" onClick={() => view.current?.zoom(-0.16)}>
            −
          </button>
          <button aria-label="回到全景" onClick={() => view.current?.home()}>
            ◎
          </button>
        </aside>
      )}
      <footer>
        <div role="status" className="world-hint">
          {issue && !panel
            ? issue
            : notice ||
              (fallback ? "当前设备使用简洁视图，点岛名可记录" : "拖动旋转视角，点选岛屿探索")}
        </div>
        <button className="write-now" onClick={() => setPanel("write")}>
          <Icon name="pen" />
          写下此刻
        </button>
      </footer>
      <dialog
        ref={dialog}
        onCancel={() => setPanel(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setPanel(null);
        }}
      >
        <div className="world-sheet">
          <button className="close-sheet" aria-label="关闭" onClick={() => setPanel(null)}>
            <Icon name="x" />
          </button>
          {panel === "write" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
            >
              <h2>写下此刻</h2>
              <div className="field-pair">
                <label>
                  留在哪座岛
                  <select value={selected} onChange={(e) => setSelected(Number(e.target.value))}>
                    {names.map((n, i) => (
                      <option key={i} value={i}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  日期
                  <input
                    type="date"
                    required
                    max={dateKey(new Date())}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
              </div>
              <label>
                时刻名称
                <input
                  required
                  maxLength={22}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={local.length ? "给这次记忆起个名字" : "第一篇的标题会成为岛名"}
                />
              </label>
              <fieldset>
                <legend>此刻的心情</legend>
                <div className="mood-options">
                  {feelings.map((f) => (
                    <button
                      type="button"
                      key={f.name}
                      aria-pressed={mood === f.name}
                      onClick={() => setMood(f.name)}
                    >
                      <span className="memory-ball" style={{ backgroundColor: f.color }} />
                      {f.name}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label>
                日记
                <textarea
                  required
                  rows={4}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="这一刻，发生了什么？"
                />
              </label>
              {issue && <p role="alert">{issue}</p>}
              <button
                className="world-primary"
                disabled={saving || !mood || !title.trim() || !text.trim() || !date}
              >
                保存并生成记忆球
              </button>
            </form>
          )}
          {panel === "island" && (
            <>
              <h2>{names[selected]}</h2>
              <p>
                {local.length
                  ? "这座岛珍藏了 " + local.length + " 段记忆。"
                  : "写下第一个重要时刻，为这座岛命名。"}
              </p>
              <button className="world-primary" onClick={() => setPanel("write")}>
                在岛上写日记
              </button>
              {list([...local].reverse())}
            </>
          )}
          {panel === "core" && (
            <>
              <h2>记忆核心</h2>
              <p>
                {records.length
                  ? "按心情重温记忆，最近收藏的排在前面。"
                  : "在岛上保存日记后，记忆球会汇聚在这里。"}
              </p>
              {records.length > 0 && <Core records={newest} renderList={list} />}
            </>
          )}
          {panel === "tree" && (
            <>
              <h2>记忆树</h2>
              <p>
                {records.length
                  ? "沿着时间，回看每一段记忆。"
                  : "写下第一篇岛屿日记，让树上结出记忆球。"}
              </p>
              <div className="tree-history">
                {chronological.map((m, i) => (
                  <section key={m.id}>
                    {chronological[i - 1]?.date !== m.date && <h3>{m.date}</h3>}
                    {list([m])}
                  </section>
                ))}
              </div>
            </>
          )}
          {panel === "mood" && (
            <>
              <h2>情绪树</h2>
              {latest ? (
                <>
                  <p>树冠会随最近一次记录的心情变色。</p>
                  <div className="phrase">
                    <Ball record={latest} />
                    <b>{latest.moods || "未填写情绪"}</b>
                    {tone && <blockquote lang="en">{tone.phrase}</blockquote>}
                  </div>
                  {list([latest])}
                </>
              ) : (
                <p>保存一段记忆，看看树冠会变成什么颜色。</p>
              )}
            </>
          )}
          {panel === "read" &&
            (current ? (
              <>
                <h2>{current.one || "一段记忆"}</h2>
                <p>
                  {current.date} · {names[current.islandId]}
                </p>
                <div className="memory-tone">
                  <Ball record={current} />
                  {current.moods || "未填写情绪"}
                </div>
                <article>{current.summary}</article>
                <a
                  className="world-primary"
                  href={"./app.html#entry/" + encodeURIComponent(current.id)}
                >
                  打开原日记
                </a>
                <button className="back-core" onClick={() => setPanel("core")}>
                  回到记忆核心
                </button>
              </>
            ) : (
              <p>这段记忆已被移除。</p>
            ))}
          {(panel === "tree" || panel === "core" || panel === "mood") && !records.length && (
            <button className="world-primary" onClick={() => setPanel("write")}>
              写下此刻
            </button>
          )}
        </div>
      </dialog>
    </main>
  );
}

function Core({
  records,
  renderList,
}: {
  records: Memory[];
  renderList: (records: Memory[]) => React.ReactNode;
}) {
  const [filter, setFilter] = useState("");
  const options = [...new Set(records.map((m) => m.moods).filter(Boolean))];
  return (
    <>
      <div className="core-filter">
        {["", ...options].map((m) => (
          <button key={m} aria-pressed={filter === m} onClick={() => setFilter(m)}>
            {m || "全部"}
          </button>
        ))}
      </div>
      {renderList(records.filter((m) => !filter || m.moods === filter))}
    </>
  );
}
