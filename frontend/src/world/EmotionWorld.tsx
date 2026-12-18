import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Icon } from "../ui";
import { mountScene, type Road } from "./scene";
import { paintSky } from "./sky";
import Music from "./Music";
import {
  islands,
  atlas,
  tints,
  palette,
  swatch,
  stages,
  emotions,
  moods,
  edge,
  pairs,
  associate,
  heading,
  type Journal,
  type Preferences,
  type Memory,
  type Journey,
} from "./atlas";
import "./world.css";
type Props = { storageKey: string; dateKey: (today: Date) => string };
type Panel =
  | "write"
  | "road"
  | "archive"
  | "core"
  | "pick"
  | "read"
  | "mood"
  | "decor"
  | "routes"
  | "edit"
  | "name"
  | "help";
function readData(key: string): Journal {
  const raw = localStorage.getItem(key);
  const data = raw === null ? { entries: [], draft: null } : JSON.parse(raw);
  if (!Array.isArray(data?.entries)) throw Error();
  return data;
}
const locations = [
  [50, 51],
  [18, 21],
  [82, 21],
  [18, 81],
  [82, 81],
];
function dot(colors: string[]) {
  return <span className="memory-ball" style={swatch(colors)} />;
}
const theme = (tone: string) => ({ "--tone": tone }) as CSSProperties;
export default function EmotionWorld({ storageKey, dateKey }: Props) {
  const [data, setData] = useState<Journal>(() => {
    try {
      return readData(storageKey);
    } catch {
      return { entries: [] };
    }
  });
  const { labels, core, links, journeys, records, harbour } = useMemo(() => atlas(data), [data]);
  const prefs = data.memoryIsland || {};
  const [focus, setFocus] = useState(-1),
    [where, setWhere] = useState(0),
    [last, setLast] = useState(0);
  const [flying, setFlying] = useState<number | null>(null);
  const [mode, setMode] = useState(0);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [k, setKey] = useState("0-1"),
    [expanded, setExpanded] = useState(false);
  const [pages, setPages] = useState<Record<string, number>>({});
  const [route, setRoute] = useState(-1),
    [editing, setEditing] = useState(-1);
  const [draftRoute, setDraftRoute] = useState<Journey>({ name: "", stops: [] });
  const [selected, setSelected] = useState(1),
    [name, setName] = useState("");
  const [reading, setReading] = useState(""),
    [preview, setPreview] = useState("");
  const [filter, setFilter] = useState(""),
    [issue, setIssue] = useState(""),
    [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false),
    [fallback, setFallback] = useState(false);
  const empty = () => ({
    title: "",
    body: "",
    date: dateKey(new Date()),
    moods: [] as string[],
    phase: "auto" as keyof typeof stages,
  });
  const [draft, setDraft] = useState(empty);
  const stage = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const view = useRef<ReturnType<typeof mountScene> | null>(null);
  const busy = useRef(false);
  const active = journeys[route];
  const step = active?.stops.indexOf(where) ?? -1;
  const path = links[k],
    ends = k.split("-").map(Number);
  const caption = ends.map((id) => labels[id]).join(" ↔ ");
  const pageNo = Math.min(pages[k] || 0, Math.max(0, Math.ceil(path.length / 10) - 1));
  const current = data.entries.find((m) => m.id === reading);
  const idx = path.findIndex((m) => m.id === reading);
  const arrivalRoad = focus > 0 && !ends.includes(focus) ? edge(0, focus) : k;
  const local = focus > 0 ? links[arrivalRoad].at(-1) || links[edge(0, focus)].at(-1) : undefined;
  const subject = current || local || core;
  const emotion = moods(preview || subject?.moods)[0];
  const phase =
    !preview && subject?.skyStage && subject.skyStage !== "auto"
      ? subject.skyStage
      : emotion?.[2] || "night";
  const options = {
    beacon: prefs.beacon !== false,
    mill: prefs.mill !== false,
    crystals: prefs.crystals !== false,
  };
  const blocked = flying !== null;
  function show(p: Panel | null) {
    setIssue("");
    setFilter("");
    setPanel(p);
  }
  function open(m: Memory, key = k) {
    const actual = links[key].includes(m)
      ? key
      : Object.keys(links).find((key) => links[key].includes(m));
    if (actual) {
      setKey(actual);
      setPages((prev) => ({ ...prev, [actual]: Math.floor(links[actual].indexOf(m) / 10) }));
    }
    setReading(m.id);
    setPreview("");
    show("read");
  }
  function road(key: string) {
    setKey(key);
    setExpanded(true);
    show("road");
  }
  function arrive(id: number) {
    setFlying(null);
    setFocus(id);
    if (id >= 0) {
      if (where !== id) setLast(where);
      setWhere(id);
    }
  }
  function travel(id: number, guide = -1) {
    if (blocked) return;
    show(null);
    setPreview("");
    setReading("");
    setMode(0);
    setRoute(guide);
    setExpanded(false);
    if (id >= 0 && where !== id) setKey(edge(where, id));
    if (id === focus) {
      view.current?.angle(0);
      return;
    }
    if (!view.current || fallback) {
      arrive(id);
      return;
    }
    setFlying(id);
    view.current.navigate(id);
  }
  function handle(target: string) {
    if (blocked) return;
    const [type, arg, ...rest] = target.split(":");
    if (type === "core") {
      if (core) open(core);
      else show("core");
    }
    if (type === "walk") show("help");
    if (type === "mood") show("mood");
    if (["ground", "land", "island"].includes(type)) {
      const i = Number(arg);
      if (focus !== i) travel(i);
      else if (i) road(edge(0, i));
      else handle("core");
    }
    if (type === "road" || type === "empty") road(arg);
    if (type === "ball") {
      const item = links[arg].find((m) => m.id === rest.join(":"));
      if (item) open(item, arg);
    }
    if (type === "mill" || type === "beacon" || type === "crystals") toggle(type);
  }
  const callbacks = useRef({ handle, arrive });
  callbacks.current = { handle, arrive };
  useEffect(() => {
    const sync = () => {
      try {
        setData(readData(storageKey));
        setIssue("");
      } catch {
        setIssue("无法读取本机日记。请检查浏览器存储权限。");
      }
    };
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
    const lost = () => {
      setFallback(true);
      setFlying(null);
    };
    try {
      view.current = mountScene(
        stage.current!,
        (s) => callbacks.current.handle(s),
        lost,
        (id) => callbacks.current.arrive(id),
      );
    } catch (err) {
      console.warn("3D 场景不可用", err);
      lost();
    }
    return () => {
      view.current?.dispose();
      view.current = null;
    };
  }, []);
  useEffect(() => {
    if (fallback) {
      view.current?.dispose();
      view.current = null;
      const canvas = stage.current!.querySelector("canvas.flat-sky") as HTMLCanvasElement;
      const resize = new ResizeObserver(() =>
        paintSky(canvas, canvas.clientWidth, canvas.clientHeight, phase),
      );
      resize.observe(canvas);
      return () => resize.disconnect();
    }
    const roads: Record<string, Road> = {};
    for (const [a, b] of pairs) {
      const key = edge(a, b),
        items = links[key];
      const start = Math.min(pages[key] || 0, Math.max(0, Math.ceil(items.length / 10) - 1)) * 10;
      const shades = palette(
        key === k && current && items.includes(current) ? current : items.at(-1),
        tints[b],
      );
      roads[key] = {
        items: items.slice(start, start + 10).map((m) => ({ id: m.id, colors: palette(m) })),
        palette: shades,
        tint: shades[0],
      };
    }
    view.current?.update({
      phase,
      harbour,
      emotion: emotion?.[0] || "",
      colors: preview && emotion ? [emotion[1]] : palette(subject),
      heart: palette(core, tints[0]),
      active: k,
      roads,
      ...options,
    });
  }, [data, reading, focus, k, pages, preview, phase, fallback]);
  useEffect(() => {
    if (panel) {
      if (!dialog.current?.open) dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    } else dialog.current?.close();
  }, [panel, reading]);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(""), 3200);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  async function change(apply: (journal: Journal, p: Preferences) => void) {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    try {
      const commit = () => {
        const journal = readData(storageKey);
        apply(journal, (journal.memoryIsland ??= {}));
        localStorage.setItem(storageKey, JSON.stringify(journal));
        setData(journal);
      };
      if (navigator.locks) await navigator.locks.request(storageKey, commit);
      else commit();
      setIssue("");
      return true;
    } catch {
      setIssue("未保存。请检查浏览器存储空间，或确认日记仍然存在。");
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  async function toggle(key: keyof typeof options) {
    if (
      await change((_, p) => {
        p[key] = !options[key];
      })
    )
      setNotice(!options[key] ? "装饰已开启" : "已关闭，可在装扮中重新开启");
  }
  async function setCore(id: string) {
    if (
      await change((journal, p) => {
        if (!journal.entries.some((m) => m.id === id)) throw Error();
        p.coreId = id;
      })
    ) {
      setNotice("核心记忆已更新，原文保持不变");
      travel(0);
    }
  }
  async function link(id: string, on: boolean) {
    if (
      await change((journal, p) => {
        if (!journal.entries.some((m) => m.id === id)) throw Error();
        associate(p, k, id, on);
      })
    ) {
      setReading("");
      setPreview("");
      road(k);
    }
  }
  async function save() {
    if (!draft.moods.length || !draft.body.trim() || !draft.title.trim()) return;
    const id = crypto.randomUUID();
    if (
      await change((j, p) => {
        const now = new Date().toISOString();
        const m = {
          id,
          created: now,
          updated: now,
          date: draft.date,
          skyStage: draft.phase,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          one: draft.title.trim(),
          summary: draft.body.trim(),
          moods: draft.moods.join("，"),
          text: "",
          question: "",
          answer: "",
          happy: "",
          hard: "",
          rating: "",
          candidates: [],
          status: "complete",
          version: 1,
        };
        j.entries.push(m);
        for (const [a, b] of pairs) if (!a) associate(p, edge(a, b), id, false);
        associate(p, k, id, true);
      })
    ) {
      const slot = path.filter((m) => m.date <= draft.date).length;
      setPages((prev) => ({ ...prev, [k]: Math.floor(slot / 10) }));
      setReading(id);
      setPreview("");
      setDraft(empty());
      show(null);
      setExpanded(true);
      setNotice("已保存日记并点亮记忆球");
    }
  }
  function list(items: Memory[], action: (m: Memory) => void) {
    return (
      <div className="memory-list">
        {items.map((m) => (
          <button key={m.id} disabled={saving} onClick={() => action(m)}>
            {dot(palette(m))}
            <span>
              <b>{heading(m)}</b>
              <small>
                {m.date} · {m.moods || "未填写情绪"}
                {m === core ? " · 核心记忆" : ""}
              </small>
            </span>
            <Icon name="right" />
          </button>
        ))}
      </div>
    );
  }
  const chooseMoods = (
    <div className="mood-options">
      {emotions.map(([label, c]) => {
        const rank = draft.moods.indexOf(label);
        return (
          <button
            key={label}
            type="button"
            aria-pressed={panel === "write" ? rank >= 0 : emotion?.[0] === label}
            disabled={panel === "write" && rank < 0 && draft.moods.length >= 3}
            onClick={() =>
              panel === "write"
                ? setDraft({
                    ...draft,
                    moods:
                      rank < 0 ? [...draft.moods, label] : draft.moods.filter((v) => v !== label),
                  })
                : setPreview(label)
            }
          >
            {dot([c])}
            {label}
            {panel === "write" && rank === 0 ? "¹" : ""}
          </button>
        );
      })}
    </div>
  );
  const pickRoad = (
    <label>
      关联道路
      <select value={k} onChange={(e) => setKey(e.target.value)}>
        {pairs.map(([a, b]) => (
          <option value={edge(a, b)} key={edge(a, b)}>
            {labels[a]} ↔ {labels[b]}
          </option>
        ))}
      </select>
    </label>
  );
  const choices = (panel === "archive" ? records : data.entries)
    .filter(
      (m) =>
        (panel !== "pick" || !path.includes(m)) &&
        (!filter || [heading(m), m.date, m.moods, m.summary, m.text].join(" ").includes(filter)),
    )
    .slice()
    .reverse();
  const points = path.slice(pageNo * 10, pageNo * 10 + 10);
  const switchView = () => {
    const next = (mode + 1) % (focus < 0 ? 2 : 3);
    setMode(next);
    view.current?.angle(next);
  };
  const edit = (i: number) => {
    setEditing(i);
    setDraftRoute(journeys[i] || { name: "", stops: [0] });
    show("edit");
  };
  return (
    <main
      className={"world" + (blocked ? " travelling" : "") + (focus < 0 ? " overview" : " visiting")}
      data-sky={phase}
    >
      <header>
        <a className="glass round" href="./?tab=review" aria-label="返回回顾">
          <Icon name="left" />
        </a>
        <h1>核心记忆岛</h1>
        <Music storageKey={storageKey} />
        <button className="glass decorate" onClick={() => show("decor")} aria-label="岛屿装扮">
          <Icon name="spark" />
          <span>装扮</span>
        </button>
        <button className="glass archive" onClick={() => show("archive")}>
          <Icon name="book" />
          记忆册 <span>{records.length}</span>
        </button>
      </header>
      <div className={"world-stage" + (fallback ? " flat" : "")} ref={stage}>
        {fallback && <canvas className="flat-sky world-sky" />}
        {labels.map((label, i) => (
          <button
            key={i}
            className={"isle-pin" + (!i ? " central" : "")}
            data-pin={i}
            style={{
              ...theme(tints[i]),
              ...(fallback ? { left: locations[i][0] + "%", top: locations[i][1] + "%" } : {}),
            }}
            aria-label={"进入" + label}
            onClick={() => travel(i)}
          >
            <i />
            {i ? label : core ? heading(core) : "核心记忆"}
            <Icon name="right" />
          </button>
        ))}
      </div>
      <div className="atlas-actions">
        {focus >= 0 && (
          <>
            <button className="glass" onClick={() => travel(-1)}>
              总览
            </button>
            {last !== where && (
              <button className="glass" onClick={() => travel(last)}>
                返回{labels[last]}
              </button>
            )}
          </>
        )}
        <button className="glass" onClick={() => show("routes")}>
          叙事路线
        </button>
        <button className="glass" onClick={() => show("mood")}>
          情绪树
        </button>
        <button className="glass round" aria-label="操作说明" onClick={() => show("help")}>
          ?
        </button>
      </div>
      <nav className="mini" aria-label="群岛地图">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {pairs.map(([a, b]) =>
            !a || edge(a, b) === k ? (
              <line
                key={edge(a, b)}
                x1={locations[a][0]}
                y1={locations[a][1]}
                x2={locations[b][0]}
                y2={locations[b][1]}
                stroke={k === edge(a, b) ? "#fff0b9" : "#bcbdea8c"}
                strokeDasharray={k === edge(a, b) ? "" : "3 3"}
              />
            ) : null,
          )}
        </svg>
        {labels.map((n, i) => (
          <button
            key={i}
            aria-label={"传送到" + n}
            title={n}
            aria-current={i === where}
            style={{ ...theme(tints[i]), left: locations[i][0] + "%", top: locations[i][1] + "%" }}
            onClick={() => travel(i)}
          >
            {i ? n.slice(0, 2) : "心"}
          </button>
        ))}
      </nav>
      {focus >= 0 && !expanded && !blocked && (
        <aside className="station">
          <h2>{labels[focus]}</h2>
          {focus > 0 ? (
            <button onClick={() => road(arrivalRoad)}>
              查看沿途 {links[arrivalRoad].length} 篇日记 ›
            </button>
          ) : (
            <button onClick={() => handle("core")}>
              {core ? heading(core) : "从日记选择核心"} ›
            </button>
          )}
          <p>
            {active
              ? active.name + " · " + (step + 1) + " / " + active.stops.length
              : "点击地面行走 · 拖动环视"}
          </p>
        </aside>
      )}
      {active && step >= 0 && !blocked && (
        <section className="tour glass">
          <button disabled={!step} onClick={() => travel(active.stops[step - 1], route)}>
            ‹ 上一站
          </button>
          <button onClick={() => show("routes")}>{active.name}</button>
          {step < active.stops.length - 1 ? (
            <button onClick={() => travel(active.stops[step + 1], route)}>下一站 ›</button>
          ) : (
            <button onClick={() => travel(-1)}>结束旅程</button>
          )}
        </section>
      )}
      {blocked && (
        <div className="in-transit" role="status">
          {flying! < 0 ? "回到总览" : "正在前往" + labels[flying!]}
        </div>
      )}
      {!fallback && (
        <aside className="lens">
          <button className="glass" aria-label="切换视角" onClick={switchView}>
            {["环视", "俯瞰", "跟随"][mode]} ⇄
          </button>
          <div className="glass">
            <button aria-label="缩小" onClick={() => view.current?.zoom(-0.16)}>
              −
            </button>
            <button
              aria-label="重置视角"
              onClick={() => {
                setMode(0);
                view.current?.angle(0);
              }}
            >
              ◎
            </button>
            <button aria-label="放大" onClick={() => view.current?.zoom(0.16)}>
              ＋
            </button>
          </div>
        </aside>
      )}
      <footer>
        {expanded && (
          <div className="road-strip">
            <div>
              <button onClick={() => road(k)}>
                {caption} · {path.length} 篇 ›
              </button>
              {path.length > 10 && (
                <>
                  <button
                    disabled={!pageNo}
                    onClick={() => setPages({ ...pages, [k]: pageNo - 1 })}
                  >
                    ‹
                  </button>
                  <small>
                    {pageNo + 1} / {Math.ceil(path.length / 10)}
                  </small>
                  <button
                    disabled={(pageNo + 1) * 10 >= path.length}
                    onClick={() => setPages({ ...pages, [k]: pageNo + 1 })}
                  >
                    ›
                  </button>
                </>
              )}
              <button onClick={() => setExpanded(false)}>收起</button>
            </div>
            <div className="bead-row">
              {Array.from({ length: 10 }, (_, j) => {
                const item = points[j];
                return (
                  <button
                    key={j}
                    title={item ? heading(item) : "关联日记"}
                    aria-label={item ? heading(item) : "关联第" + (pageNo * 10 + j + 1) + "篇日记"}
                    aria-current={!!item && item === current}
                    onClick={() => (item ? open(item) : show("pick"))}
                  >
                    {item ? dot(palette(item)) : "＋"}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="primary-bar">
          <button className="glass" onClick={() => (expanded ? road(k) : setExpanded(true))}>
            {expanded ? "关联日记" : "展开道路"}
          </button>
          <button
            className="new-memory"
            onClick={() => (!core && data.entries.length ? show("core") : show("write"))}
          >
            <Icon name={!core && data.entries.length ? "spark" : "pen"} />
            {!core && data.entries.length ? "选择核心记忆" : "写下回忆"}
          </button>
          {core && (
            <button className="glass" onClick={() => handle("core")}>
              查看核心
            </button>
          )}
        </div>
      </footer>
      {!panel && (notice || issue || fallback) && (
        <div className="world-hint" role="status">
          {issue || notice || "简洁视图 · 通过地图查看日记"}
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
              <h2>写下回忆</h2>
              {pickRoad}
              <div className="field-pair">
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
                <label>
                  阶段氛围
                  <select
                    value={draft.phase}
                    onChange={(e) =>
                      setDraft({ ...draft, phase: e.target.value as typeof draft.phase })
                    }
                  >
                    {Object.entries(stages).map(([id, v]) => (
                      <option key={id} value={id}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                时刻名称
                <input
                  required
                  maxLength={36}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </label>
              <fieldset>
                <legend>当时的心情 · 先选主情绪，最多三种</legend>
                {chooseMoods}
              </fieldset>
              <label>
                日记
                <textarea
                  required
                  rows={4}
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                />
              </label>
              <button
                disabled={
                  saving || !draft.title.trim() || !draft.body.trim() || !draft.moods.length
                }
                className="world-primary"
              >
                保存并生成记忆球
              </button>
            </form>
          )}
          {(panel === "core" || panel === "pick" || panel === "archive") && (
            <>
              <h2>
                {panel === "core"
                  ? "选择核心记忆"
                  : panel === "archive"
                    ? "记忆册"
                    : "关联已有日记"}
              </h2>
              {panel === "core" && (
                <p>选择后，按日记中的重要时刻在本机匹配主题岛。原日记保持不变。</p>
              )}
              {panel === "pick" && pickRoad}
              {panel === "archive" && (
                <button className="inline-action" onClick={() => show("core")}>
                  {core ? "更换核心记忆" : "选择核心记忆"}
                </button>
              )}
              <input
                aria-label="搜索日记"
                placeholder="搜索标题、情绪、日期"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              {list(choices, (m) => {
                if (panel === "pick") void link(m.id, true);
                else if (panel === "core") void setCore(m.id);
                else open(m);
              })}
              {!choices.length && <p>暂无匹配日记。</p>}
              <button className="world-primary" onClick={() => show("write")}>
                写下回忆
              </button>
            </>
          )}
          {panel === "road" && (
            <>
              <h2>沿途日记</h2>
              {pickRoad}
              <div className="reader-nav">
                {ends.map((i) => (
                  <button key={i} onClick={() => travel(i)}>
                    前往{labels[i]} ›
                  </button>
                ))}
              </div>
              <button className="world-primary" onClick={() => show("pick")}>
                关联已有日记
              </button>
              <button className="back-core" onClick={() => show("write")}>
                写下回忆
              </button>
              {path.length ? list(path, (m) => open(m)) : <p>这两座岛之间还没有日记。</p>}
            </>
          )}
          {panel === "read" &&
            (current ? (
              <>
                <p>
                  {current.date}
                  {idx >= 0 ? " · " + caption : ""}
                </p>
                <h2>{heading(current)}</h2>
                <div className="memory-tone">
                  {dot(palette(current))}
                  {current.moods || "未填写情绪"}
                  {current === core ? " · 核心记忆" : ""}
                </div>
                <article>{current.summary || current.text}</article>
                {idx >= 0 && (
                  <div className="reader-nav">
                    <button disabled={!idx} onClick={() => open(path[idx - 1])}>
                      ‹ 上一段
                    </button>
                    <span>
                      {idx + 1} / {path.length}
                    </span>
                    <button disabled={idx === path.length - 1} onClick={() => open(path[idx + 1])}>
                      下一段 ›
                    </button>
                  </div>
                )}
                <a
                  className="world-primary"
                  href={"./app.html?from=world#entry/" + encodeURIComponent(current.id)}
                >
                  打开原日记
                </a>
                {current === core ? (
                  <button className="back-core" onClick={() => show("core")}>
                    更换核心记忆
                  </button>
                ) : (
                  <button className="back-core" onClick={() => setCore(current.id)}>
                    设为核心记忆
                  </button>
                )}
                {idx >= 0 && (
                  <>
                    <button className="back-core" onClick={() => road(k)}>
                      查看整条道路
                    </button>
                    <button className="back-core" onClick={() => link(current.id, false)}>
                      从这条道路移除，保留原日记
                    </button>
                  </>
                )}
              </>
            ) : (
              <p>这篇日记已被移除。</p>
            ))}
          {panel === "routes" && (
            <>
              <h2>叙事路线</h2>
              {journeys.map((j, i) => (
                <section key={i} className="itinerary">
                  <h3>{j.name}</h3>
                  <p>{j.stops.map((n) => labels[n]).join(" → ")}</p>
                  <div className="reader-nav">
                    <button onClick={() => edit(i)}>调整顺序</button>
                    <button onClick={() => travel(j.stops[0], i)}>开始旅程 ›</button>
                  </div>
                </section>
              ))}
              <button className="world-primary" onClick={() => edit(-1)}>
                新建路线
              </button>
              <button className="back-core" onClick={() => road(k)}>
                查看两岛间日记
              </button>
            </>
          )}
          {panel === "edit" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const items = [...journeys];
                items[editing < 0 ? items.length : editing] = {
                  ...draftRoute,
                  name: draftRoute.name.trim(),
                };
                if (await change((_, p) => (p.journeys = items))) {
                  setRoute(-1);
                  show("routes");
                }
              }}
            >
              <h2>编排旅程</h2>
              <label>
                路线名称
                <input
                  required
                  maxLength={14}
                  value={draftRoute.name}
                  onChange={(e) => setDraftRoute({ ...draftRoute, name: e.target.value })}
                />
              </label>
              <h3>按顺序点选，重复点击可移除</h3>
              <div className="core-filter">
                {labels.map((n, i) => {
                  const stops = draftRoute.stops,
                    at = stops.indexOf(i);
                  return (
                    <button
                      type="button"
                      key={i}
                      aria-pressed={at >= 0}
                      onClick={() =>
                        setDraftRoute({
                          ...draftRoute,
                          stops: at >= 0 ? stops.filter((v) => v !== i) : [...stops, i],
                        })
                      }
                    >
                      {at >= 0 ? at + 1 + " · " : ""}
                      {n}
                    </button>
                  );
                })}
              </div>
              <p>{draftRoute.stops.map((i) => labels[i]).join(" → ")}</p>
              <button
                className="world-primary"
                disabled={!draftRoute.name.trim() || draftRoute.stops.length < 2 || saving}
              >
                保存路线
              </button>
              {editing >= 0 && (
                <button
                  type="button"
                  className="back-core"
                  onClick={async () => {
                    if (
                      await change(
                        (_, p) => (p.journeys = journeys.filter((_, i) => i !== editing)),
                      )
                    ) {
                      setRoute(-1);
                      show("routes");
                    }
                  }}
                >
                  删除路线，保留日记
                </button>
              )}
            </form>
          )}
          {panel === "mood" && (
            <>
              <h2>情绪树</h2>
              <p>预览情绪对应的树形与星空，原日记不变。</p>
              {chooseMoods}
              {emotion && (
                <div className="phrase">
                  {dot([emotion[1]])} <b>{emotion[0]}</b>
                  <blockquote lang="en">{emotion[3]}</blockquote>
                </div>
              )}
              <button
                className="world-primary"
                onClick={() => {
                  const memory = reading,
                    choice = preview;
                  travel(0);
                  setReading(memory);
                  setPreview(choice);
                }}
              >
                看看这棵树
              </button>
              <button
                className="back-core"
                onClick={() => {
                  setReading("");
                  setPreview("");
                  show(null);
                }}
              >
                恢复日记氛围
              </button>
            </>
          )}
          {panel === "decor" && (
            <>
              <h2>岛屿装扮</h2>
              {(["beacon", "mill", "crystals"] as const).map((key, i) => (
                <button
                  key={key}
                  className="switch-row"
                  aria-pressed={options[key]}
                  onClick={() => toggle(key)}
                >
                  {["引路灯塔", "风车", "星光水晶"][i]}
                  <span>{options[key] ? "已开启" : "已关闭"}</span>
                </button>
              ))}
              <h3>岛屿名称</h3>
              {labels.map(
                (label, i) =>
                  i > 0 && (
                    <button
                      key={i}
                      className="switch-row"
                      onClick={() => {
                        setName(label);
                        setSelected(i);
                        show("name");
                      }}
                    >
                      {label}
                      <span>修改</span>
                    </button>
                  ),
              )}
              <details>
                <summary>
                  <Icon name="lock" /> AI 专属岛屿 · 付费解锁
                </summary>
                <p>尚未开放。当前仅展示入口，不会上传日记。</p>
              </details>
            </>
          )}
          {panel === "name" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (
                  await change((_, p) => {
                    const names = [...(p.names || islands.slice(1))];
                    names[selected - 1] = name.trim();
                    p.names = names;
                  })
                )
                  show("decor");
              }}
            >
              <h2>修改岛名</h2>
              <label>
                岛屿名称
                <input value={name} maxLength={9} onChange={(e) => setName(e.target.value)} />
              </label>
              <button className="world-primary" disabled={!name.trim() || saving}>
                保存名称
              </button>
            </form>
          )}
          {panel === "help" && (
            <>
              <h2>探索记忆群岛</h2>
              <h3>从一篇日记开始</h3>
              <p>
                在记忆册选定核心，系统按日记内容匹配主题。点击道路或展开道路，选择两座岛，可补充或移除关联。
              </p>
              <h3>移动与观察</h3>
              <p>
                点选岛屿或小地图传送。上岛后点击地面行走，也可以用方向键或
                WASD。拖动环视，滚轮缩放，切换到跟随视角可近看人物。
              </p>
              <h3>沿途日记</h3>
              <p>
                每段路依日期展示十个位置，点彩球查看，空位可关联日记。记忆与路线保存在当前浏览器。
              </p>
            </>
          )}
          {issue && <p role="alert">{issue}</p>}
        </div>
      </dialog>
    </main>
  );
}
