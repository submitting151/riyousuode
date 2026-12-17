import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Icon } from "../ui";
import { mountScene, type Phase } from "./scene";
import { paintRoutes, routePoint, paintSky } from "./sky";
import "./world.css";

const names = ["自我成长", "相遇相伴", "热爱与梦想", "去看世界"];
const colors = ["#89e8e3", "#ffa4ca", "#f9c277", "#b99cff"];
const icons = ["sprout", "heart", "star", "compass"] as const;
const feelings = [
  { name: "开心", color: "#ffbe47", phase: "warm", phrase: "I'm great" },
  { name: "焦虑", color: "#ff8848", phase: "dusk", phrase: "I'm good, I'm not good enough" },
  { name: "平静", color: "#67e9c9", phase: "night", phrase: "I'm at peace" },
  { name: "忧伤", color: "#669eff", phase: "dusk", phrase: "It's okay to feel sad" },
  { name: "愤怒", color: "#ff5a78", phase: "dusk", phrase: "I need a moment" },
  { name: "期待", color: "#d493ff", phase: "warm", phrase: "I'm looking forward to it" },
] as const;
const stages = { auto: "跟随情绪", night: "星夜", warm: "暖光", dusk: "低谷" };
const decorations = { beacon: "引路灯塔", mill: "风车", crystals: "星光水晶" };
type Stage = keyof typeof stages;
type Memory = {
  id: string;
  islandId?: number;
  one: string;
  summary: string;
  text: string;
  moods: string;
  date: string;
  created: string;
  skyStage?: Stage;
};
type Preferences = {
  coreId?: string;
  names?: string[];
  beacon?: boolean;
  mill?: boolean;
  crystals?: boolean;
};
type Journal = { entries: Memory[]; memoryIsland?: Preferences };
type Props = { storageKey: string; dateKey: (today: Date) => string };
type Panel = "write" | "path" | "archive" | "core" | "pick" | "read" | "mood" | "decor" | "rename";
type Destination = "core" | "path";
const attached = (m: Memory) => Number.isInteger(m.islandId) && !!names[m.islandId!];
const heading = (m: Memory) =>
  m.one || m.summary?.slice(0, 28) || m.text?.slice(0, 28) || "未命名回忆";
const tone = (m?: Memory) => feelings.find((f) => f.name === m?.moods?.split(/[,，]/)[0]?.trim());
const colorOf = (m?: Memory) => tone(m)?.color || "#b7a2ff";
const order = (a: Memory, b: Memory) =>
  a.date.localeCompare(b.date) || (a.created || "").localeCompare(b.created || "");
function readData(key: string): Journal {
  const raw = localStorage.getItem(key);
  const data = raw === null ? { entries: [], draft: null } : JSON.parse(raw);
  if (!Array.isArray(data?.entries)) throw Error("无法读取日记");
  return data;
}
function SymbolIcon({ kind }: { kind: (typeof icons)[number] | "paint" | "moon" | "home" }) {
  const paths = {
    sprout: "M12 21v-7Q3 15 3 6q9 0 9 8 0-10 9-11 0 9-9 11",
    heart: "M12 20C-7 8 7 0 12 8c5-8 19 0 0 12Z",
    star: "M12 2q1 9 10 10-9 1-10 10Q11 13 2 12 11 11 12 2Z",
    compass: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16.5 7.5l-3 6-6 3 3-6Z",
    paint: "M13 16c-2 2 3 6-2 6a10 10 0 1 1 11-10c0 6-6 1-9 4ZM6 12h1m1-5h1m4-1h1m3 4h1",
    moon: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11ZM17 3v6m-3-3h6",
    home: "M5 10V5h5m4 0h5v5m0 4v5h-5m-4 0H5v-5M9 12h6m-3-3v6",
  };
  return (
    <svg
      aria-hidden
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[kind]} />
    </svg>
  );
}
const shade = (v: string) => ({ "--tint": v }) as CSSProperties;
function Ball({ record }: { record: Memory }) {
  return <span className="memory-ball" style={{ backgroundColor: colorOf(record) }} />;
}

export default function EmotionWorld({ storageKey, dateKey }: Props) {
  const [data, setData] = useState<Journal>(() => {
    try {
      return readData(storageKey);
    } catch {
      return { entries: [] };
    }
  });
  const [panel, setPanel] = useState<Panel | null>(null);
  const [selected, setSelected] = useState(0);
  const [dest, setDest] = useState<Destination>("path");
  const [openId, setOpenId] = useState("");
  const [preview, setPreview] = useState("");
  const [issue, setIssue] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [rename, setRename] = useState("");
  const [filter, setFilter] = useState("");
  const [draft, setDraft] = useState({
    title: "",
    date: dateKey(new Date()),
    body: "",
    mood: "",
    phase: "auto" as Stage,
  });
  const [fallback, setFallback] = useState(false);
  const [portrait, setPortrait] = useState(innerWidth < innerHeight * 0.88);
  const root = useRef<HTMLDivElement>(null);
  const tracks = useRef<HTMLCanvasElement>(null);
  const flatSky = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof mountScene> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const prefs = data.memoryIsland || {};
  const labels = names.map((n, i) => prefs.names?.[i] || n);
  const records = data.entries.filter(attached);
  const paths = labels.map((_, i) => records.filter((m) => m.islandId === i).sort(order));
  const current = records.find((m) => m.id === openId);
  const core = records.find((m) => m.id === prefs.coreId) || records[0];
  const focused = current || records.at(-1);
  const mood = feelings.find((f) => f.name === preview) || tone(focused);
  const phase: Phase =
    !preview && focused?.skyStage && focused.skyStage !== "auto"
      ? focused.skyStage
      : mood?.phase || "night";
  const path = paths[selected];
  const index = path.findIndex((m) => m.id === openId);
  const options = {
    beacon: prefs.beacon !== false,
    mill: prefs.mill !== false,
    crystals: prefs.crystals !== false,
  };

  function show(next: Panel | null) {
    setIssue("");
    setPanel(next);
  }
  function openRecord(entry: Memory) {
    setSelected(entry.islandId!);
    setOpenId(entry.id);
    setPreview("");
    show("read");
  }
  function selectTarget(target: string) {
    if (target.startsWith("ball:")) {
      const entry = records.find((m) => m.id === target.slice(5));
      if (entry) openRecord(entry);
    } else if (target === "core") {
      if (core) openRecord(core);
      else {
        setDest("core");
        show("core");
      }
    } else if (target === "mood") show("mood");
    else if (target in decorations) toggle(target as keyof typeof decorations);
  }
  const handle = useRef(selectTarget);
  handle.current = selectTarget;
  useEffect(() => {
    function sync() {
      try {
        setData(readData(storageKey));
        setIssue("");
      } catch {
        setIssue("无法读取本机日记，请检查存储权限。");
      }
    }
    const storage = (e: StorageEvent) => {
      if (e.key === storageKey || !e.key) sync();
    };
    sync();
    window.addEventListener("pageshow", sync);
    window.addEventListener("storage", storage);
    return () => {
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("storage", storage);
    };
  }, [storageKey]);
  useEffect(() => {
    const container = root.current!;
    try {
      view.current = mountScene(
        container,
        (target) => handle.current(target),
        () => setFallback(true),
      );
    } catch {
      setFallback(true);
    }
    const observer = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = container;
      const narrow = w < h * 0.88;
      setPortrait(narrow);
      paintRoutes(tracks.current!, w, h, colors, narrow);
    });
    observer.observe(container);
    return () => {
      observer.disconnect();
      view.current?.dispose();
      view.current = null;
    };
  }, []);
  useEffect(() => {
    if (fallback) {
      const canvas = flatSky.current!;
      const observer = new ResizeObserver(() =>
        paintSky(canvas, canvas.clientWidth, canvas.clientHeight, phase),
      );
      observer.observe(canvas);
      return () => observer.disconnect();
    }
    view.current?.update({
      phase,
      emotion: mood?.name || "",
      color: mood?.color || "#bb87ff",
      heart: core ? colorOf(core) : "#ffbf66",
      records: records.map((m) => ({ id: m.id, color: colorOf(m) })),
      ...options,
    });
  }, [data, preview, openId, fallback, phase]);
  useEffect(() => {
    if (panel) {
      if (!dialog.current?.open) dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
  }, [panel, openId]);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(id);
  }, [notice]);

  async function change(apply: (journal: Journal, p: Preferences) => void) {
    if (saving) return false;
    setSaving(true);
    try {
      const commit = () => {
        const journal = readData(storageKey);
        const prefs = (journal.memoryIsland ??= {});
        apply(journal, prefs);
        localStorage.setItem(storageKey, JSON.stringify(journal));
        setData(journal);
      };
      if (navigator.locks) await navigator.locks.request(storageKey, commit);
      else commit();
      setIssue("");
      return true;
    } catch {
      setIssue("未能保存，请检查浏览器存储空间或刷新后重试。");
      return false;
    } finally {
      setSaving(false);
    }
  }
  async function toggle(key: keyof typeof decorations) {
    const enabled = !options[key];
    if (
      await change((_, p) => {
        p[key] = enabled;
      })
    ) {
      setNotice(decorations[key] + (enabled ? "已开启" : "已关闭，可在装扮中开启"));
    }
  }
  function compose(i: number, destination: Destination = "path") {
    setSelected(i);
    setDest(destination);
    show("write");
  }
  function choose(destination: Destination) {
    setDest(destination);
    show("pick");
  }
  async function save(existing?: Memory) {
    const id = existing?.id || crypto.randomUUID();
    const ok = await change((journal, p) => {
      if (existing) {
        const entry = journal.entries.find((e) => e.id === id);
        if (!entry) throw Error("removed");
        if (!attached(entry)) entry.islandId = selected;
      } else {
        const now = new Date().toISOString();
        journal.entries.push({
          id,
          created: now,
          updated: now,
          date: draft.date,
          islandId: selected,
          skyStage: draft.phase,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          one: draft.title.trim(),
          summary: draft.body.trim(),
          moods: draft.mood,
          text: "",
          question: "",
          answer: "",
          happy: "",
          hard: "",
          rating: "",
          candidates: [],
          status: "complete",
          version: 1,
        } as Memory);
      }
      if (dest === "core") p.coreId = id;
      else if (!journal.entries.some((m) => attached(m) && m.id === p.coreId))
        p.coreId = journal.entries.find(attached)?.id;
    });
    if (!ok) return;
    if (!existing)
      setDraft({ title: "", date: dateKey(new Date()), body: "", mood: "", phase: "auto" });
    setOpenId(id);
    setPreview("");
    show(null);
    view.current?.home();
    setNotice(
      dest === "core" || !core ? "核心记忆已点亮" : "记忆球已加入「" + labels[selected] + "」",
    );
  }
  function list(items: Memory[], pick = false) {
    return (
      <div className="memory-list">
        {items.map((m) => (
          <button key={m.id} disabled={saving} onClick={() => (pick ? save(m) : openRecord(m))}>
            <Ball record={m} />
            <span>
              <b>{heading(m)}</b>
              <small>
                {m.date} · {m.moods || "未填写情绪"}
                {core?.id === m.id ? " · 核心记忆" : ""}
              </small>
            </span>
            <Icon name={pick ? "plus" : "right"} />
          </button>
        ))}
      </div>
    );
  }
  const addable = data.entries.filter((m) => dest === "core" || !attached(m)).reverse();
  const chooseMood = (
    <div className="mood-options">
      {feelings.map((f) => (
        <button
          type="button"
          key={f.name}
          aria-pressed={(panel === "write" ? draft.mood : mood?.name) === f.name}
          onClick={() =>
            panel === "write" ? setDraft({ ...draft, mood: f.name }) : setPreview(f.name)
          }
        >
          <span className="memory-ball" style={{ backgroundColor: f.color }} />
          {f.name}
        </button>
      ))}
    </div>
  );
  const pathPicker = (
    <label>
      成长路径
      <select value={selected} onChange={(e) => setSelected(Number(e.target.value))}>
        {labels.map((n, i) => (
          <option key={i} value={i}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <main className="world" data-sky={phase}>
      <header>
        <a className="glass round" aria-label="返回回顾" href="./?tab=review">
          <Icon name="left" />
        </a>
        <h1>核心记忆岛</h1>
        <button className="glass decorate" onClick={() => show("decor")} aria-label="岛屿装扮">
          <SymbolIcon kind="paint" />
          <span>装扮</span>
        </button>
        <button
          className="glass archive"
          onClick={() => {
            setFilter("");
            show("archive");
          }}
        >
          <Icon name="book" />
          记忆册 <span>{records.length}</span>
        </button>
      </header>
      <div className={"world-stage" + (fallback ? " flat" : "")} ref={root}>
        {fallback && <canvas ref={flatSky} className="world-sky flat-sky" aria-hidden="true" />}
        <canvas ref={tracks} className="routes" aria-hidden="true" />
        {paths.map((entries, i) => {
          const [x, y] = routePoint(i, 1, portrait);
          const visible = entries.slice(-3);
          return (
            <div key={i} style={shade(colors[i])}>
              <button
                className="path-marker"
                style={{ left: x * 100 + "%", top: y * 100 + "%" }}
                onClick={() => {
                  setSelected(i);
                  setOpenId(entries.at(-1)?.id || "");
                  setPreview("");
                  show("path");
                }}
              >
                <span>
                  <SymbolIcon kind={icons[i]} />
                </span>
                <b>{labels[i]}</b>
                <small>{entries.length ? entries.length + " 段回忆" : "添加回忆"}</small>
              </button>
              {[0, 1, 2, 3].map((j) => {
                const [px, py] = routePoint(
                  i,
                  portrait ? 0.2 + j * 0.185 : 0.245 + j * 0.175,
                  portrait,
                );
                const item = visible[j];
                return (
                  <button
                    key={j}
                    className={
                      "path-point " + (item ? "filled" : j === visible.length ? "next" : "empty")
                    }
                    style={{
                      left: px * 100 + "%",
                      top: py * 100 + "%",
                      ...shade(item ? colorOf(item) : colors[i]),
                    }}
                    aria-label={item ? heading(item) : "在" + labels[i] + "添加回忆"}
                    onClick={() => (item ? openRecord(item) : compose(i))}
                  >
                    <span>{!item && j === visible.length ? "＋" : ""}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
        <button className="core-label" onClick={() => selectTarget("core")}>
          <SymbolIcon kind="star" />
          <span>{core ? heading(core) : "点亮核心记忆"}</span>
          <Icon name="right" className="size-4" />
        </button>
      </div>
      <footer>
        <button className="glass tone-switch" onClick={() => show("mood")} aria-label="情绪树">
          <SymbolIcon kind="moon" />
          <span>情绪树</span>
        </button>
        <button className="write-now" onClick={() => compose(selected)}>
          <Icon name="pen" />
          写下回忆
        </button>
        <aside className="glass camera" aria-label="视角控制">
          {!fallback && (
            <>
              <button aria-label="缩小" onClick={() => view.current?.zoom(-0.14)}>
                −
              </button>
              <button aria-label="回到全景" onClick={() => view.current?.home()}>
                <SymbolIcon kind="home" />
              </button>
              <button aria-label="放大" onClick={() => view.current?.zoom(0.14)}>
                ＋
              </button>
            </>
          )}
        </aside>
      </footer>
      {(notice || (issue && !panel) || fallback) && (
        <div className="world-hint" role="status">
          {issue || notice || "简洁视图 · 点击路径查看记忆"}
        </div>
      )}
      <dialog
        ref={dialog}
        onCancel={() => show(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) show(null);
        }}
      >
        <div className="world-sheet">
          <button className="close-sheet" aria-label="关闭" onClick={() => show(null)}>
            <Icon name="x" />
          </button>
          {panel === "write" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
            >
              <h2>{dest === "core" ? "写下核心记忆" : "写下回忆"}</h2>
              <div className="field-pair">
                {pathPicker}
                <label>
                  日期
                  <input
                    type="date"
                    required
                    max={dateKey(new Date())}
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  />
                </label>
              </div>
              <label>
                时刻名称
                <input
                  required
                  maxLength={30}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="给这一刻取个名字"
                />
              </label>
              <fieldset>
                <legend>当时的心情</legend>
                {chooseMood}
              </fieldset>
              <label>
                阶段氛围
                <select
                  value={draft.phase}
                  onChange={(e) => setDraft({ ...draft, phase: e.target.value as Stage })}
                >
                  {Object.entries(stages).map(([id, name]) => (
                    <option value={id} key={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                日记
                <textarea
                  required
                  rows={4}
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  placeholder="你还记得哪些细节？"
                />
              </label>
              <button
                className="world-primary"
                disabled={
                  saving || !draft.mood || !draft.title.trim() || !draft.body.trim() || !draft.date
                }
              >
                保存并生成记忆球
              </button>
            </form>
          )}
          {panel === "core" && (
            <>
              <h2>点亮核心记忆</h2>
              <p>选一段对你意义最深的经历，放在树下。以后可以更换。</p>
              <button className="world-primary" onClick={() => compose(selected, "core")}>
                写下核心记忆
              </button>
              <button className="back-core" onClick={() => choose("core")}>
                从已有日记选择
              </button>
            </>
          )}
          {panel === "path" && (
            <>
              <h2>{labels[selected]}</h2>
              <button
                className="inline-action"
                onClick={() => {
                  setRename(labels[selected]);
                  show("rename");
                }}
              >
                修改路径名称
              </button>
              {path.length ? list(path) : <p>为这条路留下第一段回忆，之后可以随时补写。</p>}
              <button className="world-primary" onClick={() => compose(selected)}>
                添加回忆
              </button>
              <button className="back-core" onClick={() => choose("path")}>
                从已有日记选择
              </button>
            </>
          )}
          {panel === "rename" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (
                  await change((_, p) => {
                    const next = [...(p.names || names)];
                    next[selected] = rename.trim();
                    p.names = next;
                  })
                )
                  show("path");
              }}
            >
              <h2>修改路径名称</h2>
              <label>
                路径名称
                <input
                  autoFocus
                  required
                  maxLength={12}
                  value={rename}
                  onChange={(e) => setRename(e.target.value)}
                />
              </label>
              <button className="world-primary" disabled={saving || !rename.trim()}>
                保存名称
              </button>
            </form>
          )}
          {panel === "pick" && (
            <>
              <h2>{dest === "core" ? "选择核心记忆" : "选择日记"}</h2>
              <p>已有日记直接关联，之后的编辑会同步显示。</p>
              {dest === "core" && pathPicker}
              {list(addable, true)}
              {!addable.length && (
                <>
                  <p>暂无可选的日记。</p>
                  <button className="world-primary" onClick={() => compose(selected, dest)}>
                    写下回忆
                  </button>
                </>
              )}
            </>
          )}
          {panel === "archive" && (
            <>
              <h2>记忆册</h2>
              {records.length ? (
                <>
                  <div className="core-filter">
                    {["", ...new Set(records.map((m) => m.moods).filter(Boolean))].map((m) => (
                      <button key={m} aria-pressed={filter === m} onClick={() => setFilter(m)}>
                        {m || "全部"}
                      </button>
                    ))}
                  </div>
                  {list(
                    records
                      .filter((m) => !filter || m.moods === filter)
                      .sort(order)
                      .reverse(),
                  )}
                </>
              ) : (
                <p>点亮核心记忆，或沿着一条路径写下第一次经历。</p>
              )}
              <button className="world-primary" onClick={() => choose("core")}>
                选择核心记忆
              </button>
            </>
          )}
          {panel === "mood" && (
            <>
              <h2>情绪树</h2>
              <p>点选心情预览树形和星空，回看日记时会恢复当时的氛围。</p>
              {chooseMood}
              {mood && (
                <div className="phrase">
                  <b>{mood.name}</b>
                  <blockquote lang="en">{mood.phrase}</blockquote>
                </div>
              )}
              <button className="world-primary" onClick={() => show(null)}>
                看看这棵树
              </button>
              {preview && (
                <button className="back-core" onClick={() => setPreview("")}>
                  恢复日记氛围
                </button>
              )}
            </>
          )}
          {panel === "decor" && (
            <>
              <h2>岛屿装扮</h2>
              <p>默认岛屿 · 点选装饰，改变岛上的风景。</p>
              {Object.entries(decorations).map(([k, label]) => {
                const key = k as keyof typeof decorations;
                return (
                  <button
                    className="switch-row"
                    key={k}
                    disabled={saving}
                    aria-pressed={options[key]}
                    onClick={() => toggle(key)}
                  >
                    {label}
                    <span>{options[key] ? "已开启" : "已关闭"}</span>
                  </button>
                );
              })}
              <details>
                <summary>
                  <Icon name="lock" /> AI 专属岛屿 · 付费解锁
                </summary>
                <p>尚未开放。未来可选择授权的日记，生成个人场景与装饰。当前仅展示入口。</p>
              </details>
            </>
          )}
          {panel === "read" &&
            (current ? (
              <>
                <p>
                  {labels[selected]} · {current.date}
                </p>
                <h2>{heading(current)}</h2>
                <div className="memory-tone">
                  <Ball record={current} />
                  {current.moods || "未填写情绪"} {core?.id === current.id && " · 核心记忆"}
                </div>
                <article>{current.summary || current.text}</article>
                <div className="reader-nav">
                  <button disabled={index <= 0} onClick={() => openRecord(path[index - 1])}>
                    ‹ 上一段
                  </button>
                  <span>
                    {index + 1} / {path.length}
                  </span>
                  {index + 1 < path.length ? (
                    <button onClick={() => openRecord(path[index + 1])}>下一段 ›</button>
                  ) : (
                    <button onClick={() => compose(selected)}>续写 ＋</button>
                  )}
                </div>
                <a
                  className="world-primary"
                  href={"./app.html#entry/" + encodeURIComponent(current.id)}
                >
                  打开原日记
                </a>
                {core?.id !== current.id ? (
                  <button
                    className="back-core"
                    disabled={saving}
                    onClick={async () => {
                      if (
                        await change((_, p) => {
                          p.coreId = current.id;
                        })
                      ) {
                        show(null);
                        setNotice("已设为核心记忆");
                      }
                    }}
                  >
                    设为核心记忆
                  </button>
                ) : (
                  <button className="back-core" onClick={() => choose("core")}>
                    更换核心记忆
                  </button>
                )}
                <button className="back-core" onClick={() => show("path")}>
                  查看整条路径
                </button>
              </>
            ) : (
              <p>这段记忆已被移除。</p>
            ))}
          {issue && <p role="alert">{issue}</p>}
        </div>
      </dialog>
    </main>
  );
}
