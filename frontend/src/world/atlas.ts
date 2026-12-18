export const islands = ["核心记忆", "观星岛", "聚餐岛", "实习岛", "蛋糕岛"];
export const tints = ["#ffdb87", "#7ce8ee", "#ff9e84", "#9db2ff", "#ff9dd7"];
export const stages = { auto: "跟随情绪", night: "星夜", warm: "暖光", dusk: "低谷" };
export const emotions = [
  ["高兴", "#ffda39", "warm", "I'm great", /高兴|开心|喜悦|快乐|幸福|明亮|轻松|兴奋/],
  ["忧伤", "#4898ff", "dusk", "It's okay to feel sad", /忧伤|伤心|难过|悲伤|委屈|悲痛/],
  ["惊吓", "#c09cff", "dusk", "I can pause", /惊吓|吓到|惊恐|恐慌|惊慌|恐惧/],
  ["焦虑", "#ee6313", "dusk", "I'm good, I'm not good enough", /焦虑|焦躁|紧张|不安/],
  ["担惊受怕", "#ff85bf", "dusk", "I need some comfort", /担惊受怕|害怕|担心|担忧/],
  ["讨厌", "#75ce52", "night", "I know my boundaries", /讨厌|厌恶|反感/],
  ["羡慕", "#c089ff", "night", "I have my own pace", /羡慕|嫉妒/],
  ["低落", "#3f2361", "dusk", "I can take my time", /颓废|低落|沮丧|消沉|疲惫|累|抑郁/],
  ["愤怒", "#ff393b", "dusk", "I need a moment", /愤怒|生气|气愤|恼火|烦躁/],
  ["平静", "#64e9cc", "night", "I'm at peace", /平静|安宁|安心/],
  ["期待", "#e297ff", "warm", "I'm looking forward to it", /期待|希望/],
] as const;
export type Memory = {
  id: string;
  islandId?: number;
  one: string;
  summary: string;
  text: string;
  moods: string;
  date: string;
  created: string;
  skyStage?: keyof typeof stages;
};
export type Journey = { name: string; stops: number[] };
export type Preferences = {
  coreId?: string;
  names?: string[];
  beacon?: boolean;
  newIslands?: string[];
  members?: Record<string, string[]>;
  excluded?: Record<string, string[]>;
  generation?: Record<string, boolean>;
  designs?: Record<string, Design>;
  explicitJourneys?: boolean;
  crystals?: boolean;
  links?: Record<string, string[]>;
  hidden?: Record<string, string[]>;
  journeys?: Journey[];
};
export type Journal = { entries: Memory[]; memoryIsland?: Preferences };
export const edge = (a: number, b: number) => [a, b].sort((x, y) => x - y).join("-");

export const heading = (m: Memory) =>
  m.one || m.summary?.slice(0, 30) || m.text?.slice(0, 30) || "未命名回忆";
export function moods(value = "") {
  const parts = value.split(/[,，、；;|/\s]+/).filter(Boolean);
  return Array.from(
    new Set(parts.flatMap((part) => emotions.filter((f) => f[4].test(part)))),
  ).slice(0, 3);
}
export function palette(m?: Memory, fallback = "#bea4ff") {
  const colors = moods(m?.moods).map((f) => f[1]);
  return colors.length ? colors : [fallback];
}
export function swatch(colors: string[]) {
  return {
    background:
      "radial-gradient(circle at 31% 24%,white,transparent 28%),radial-gradient(circle at 42% 35%,transparent 32%,#210e484d 88%),linear-gradient(125deg," +
      colors[0] +
      " 42%," +
      colors
        .slice(1)
        .concat(colors.length === 1 ? [colors[0]] : [])
        .join(",") +
      ")",
  };
}

export type Design = {
  revision: string;
  overview: string;
  highlights: { text: string; source_id: string }[];
};
export function atlas(data: Journal) {
  const p = data.memoryIsland || {};
  const labels = [...islands, ...(p.newIslands || [])].map(
    (label, i) => (i && p.names?.[i - 1]) || label,
  );
  const entries = [...data.entries].sort(
    (a, b) => a.date.localeCompare(b.date) || (a.created || "").localeCompare(b.created || ""),
  );
  const core = entries.find((m) => m.id === p.coreId);
  // The old editor stored its two examples alongside manually authored journeys.
  const journeys = (p.journeys || []).filter(
    (j) =>
      j.stops.length >= 2 &&
      j.stops.every((i) => labels[i]) &&
      (p.explicitJourneys ||
        !(
          (j.name === "成长路线" && j.stops.join() === "0,1,2,4") ||
          (j.name === "实习路线" && j.stops.join() === "0,3,2")
        )),
  );
  const pairs: number[][] = [];
  const links: Record<string, Memory[]> = {};
  for (const { stops } of journeys)
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1],
        b = stops[i],
        k = edge(a, b);
      if (links[k]) continue;
      const ids = new Set(p.links?.[k]);
      links[k] = entries.filter((m) => ids.has(m.id));
      pairs.push([a, b]);
    }
  // Preserve pre-upgrade island entries and explicit assignments without inferring connections.
  const members = labels.map((_, i) => {
    const ids = new Set(p.members?.[i]);
    const excluded = new Set(p.excluded?.[i]);
    // Route entries belong only to the road, never to either island's AI context.
    return entries.filter(
      (m) =>
        (i === 0 && m === core) ||
        (!excluded.has(m.id) && (ids.has(m.id) || (i > 0 && m.islandId === i - 1))),
    );
  });
  const visible = new Set([...members.flat(), ...Object.values(links).flat()]);
  const harbour = members[1].some((m) =>
    /旅行|海边|出游|旅游/.test([m.one, m.summary, m.text].join(" ")),
  );
  if (harbour && !p.names?.[0]) labels[1] = "远行岛";
  return {
    labels,
    core,
    links,
    journeys,
    harbour,
    pairs,
    members,
    records: entries.filter((m) => visible.has(m)),
  };
}
export function associate(p: Preferences, k: string, id: string, on: boolean) {
  const route = k.includes("-");
  for (const attr of (route ? ["links"] : ["members", "excluded"]) as (
    | "links"
    | "members"
    | "excluded"
  )[]) {
    const dict = (p[attr] ??= {});
    const set = new Set(dict[k]);
    if (on === (attr === "links" || attr === "members")) set.add(id);
    else set.delete(id);
    dict[k] = Array.from(set);
  }
}
export function islandColor(i: number) {
  return tints[i] || ["#e9b3ff", "#86f2c4", "#ffb378", "#a8aeff"][(i - 5) % 4];
}
export function signature(s: string) {
  let v = 2166136261;
  for (let i = 0; i < s.length; i++) v = Math.imul(v ^ s.charCodeAt(i), 16777619);
  return v >>> 0;
}
export function describe(entries: Memory[], stored?: Design, island = islands.length) {
  const samples = entries.slice(-20).map((m, i) => ({
    id: "m" + i,
    date: m.date,
    one: (m.one || "").slice(0, 80),
    summary: (m.summary || m.text || "").slice(0, 740),
    moods: (m.moods || "").slice(0, 48),
  }));
  const revision = signature(JSON.stringify([entries.length, samples])).toString(36);
  const ai = stored?.revision === revision ? stored : undefined;
  const snippets = ai?.highlights.map((h) => h.text) || [];
  const focus =
    ai?.highlights.map((h) => samples.find((v) => v.id === h.source_id)).filter(Boolean) || [];
  const words = ai
    ? [...snippets, ai.overview].join(" ")
    : samples.map((m) => m.one + " " + m.summary).join(" ");
  const count = entries.length;
  const completeness = entries.reduce(
    (n, m) =>
      n +
      0.4 +
      (m.moods?.trim() ? 0.2 : 0) +
      (m.one?.trim() ? 0.1 : 0) +
      Math.min(1, (m.summary || m.text || "").length / 60) * 0.3,
    0,
  );
  const growth = 1 - Math.exp(-completeness * 0.37);
  const themes = [
    [/海边|海湾|海岸|海滩|大海|沙滩|海浪|雨|旅行|湖|河|船|游泳/g, "海湾"],
    [/山|攀|挑战|目标|坚持|突破|竞赛|运动|跑步/g, "峰峦"],
    [/花|春|森林|公园|树|草|陪伴|朋友|家人|温暖|开心|聚餐|生日/g, "花园"],
    [/工作|实习|项目|代码|城市|建筑|设计|学习|毕业|考试/g, "阶地"],
  ] as const;
  const theme = themes
    .map(([re, name]) => ({ name, hits: words.match(re) || [] }))
    .sort((a, b) => b.hits.length - a.hits.length)[0];
  const profile = theme.hits.length ? theme.name : "星礁";
  const tones = Array.from(new Set(samples.flatMap((m) => moods(m.moods).map((f) => f[0]))));
  const sample = entries.at(-1);
  const seed = signature(words);
  const sources = focus.map((f) => Number(f!.id.slice(1)) + count - samples.length);
  const overview =
    ai?.overview ||
    (!sample
      ? "这里还没有日记。"
      : (count === 1
          ? ""
          : "从「" +
            heading(entries[0]).slice(0, 22) +
            "」到「" +
            heading(sample).slice(0, 22) +
            "」。") + (sample.summary || sample.text || heading(sample)).slice(0, 106));
  return {
    samples,
    revision,
    ai,
    overview,
    tones,
    terrainReason: {
      海湾: "水岸与远行的记忆，在岛边汇成一片海湾。",
      峰峦: "山野与挑战的印记，化成岛上起伏的山峰。",
      花园: "草木或相伴的片段，在岛上长成花园。",
      阶地: "学习与工作的足迹，铺成层层阶地。",
      星礁: "最初的星礁已成形，再添几篇日记，海岸会继续延展。",
    }[profile],
    form: {
      growth,
      seed,
      profile,
      sources,
      colors: palette(entries[sources[0]] || sample),
    },
    reason: !sample
      ? [
          "选一篇最重要的日记作为核心，原文会完整保留。",
          "望远镜正对着星空，等你留下第一次出发或实现心愿的那一天。",
          "餐桌已经摆好，选一篇和重要的人一起吃饭的日记吧。",
          "这里可以收藏从第一次面试到完成第一个项目的经历。",
          "把生日、庆祝，或一块让你记了很久的甜点留在这里。",
        ][island] || "加入第一篇日记后，星光会凝成陆地。"
      : (ai && snippets.length
          ? "重要片段「" + snippets[0].slice(0, 50) + "」"
          : "起点是 " + entries[0].date + " 的「" + heading(entries[0]).slice(0, 30) + "」") +
        "。" +
        (tones.length ? "这里留下了" + tones.slice(0, 3).join("、") + "的感受。" : ""),
  };
}
export async function generateDesign(
  info: ReturnType<typeof describe>,
  signal: AbortSignal,
): Promise<Design> {
  const request =
    (window as Window & { diaryFetch?: (url: string, options: RequestInit) => Promise<Response> })
      .diaryFetch || fetch;
  const res = await request("/api/review", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ entries: info.samples }),
    signal,
  });
  const { ok, data } = await res.json();
  if (
    !res.ok ||
    !ok ||
    typeof data?.overview !== "string" ||
    !data.overview.trim() ||
    !Array.isArray(data.highlights) ||
    data.highlights.some(
      (v: Design["highlights"][number]) =>
        typeof v?.text !== "string" || !info.samples.some((m) => m.id === v.source_id),
    )
  )
    throw Error();
  return {
    revision: info.revision,
    overview: data.overview,
    highlights: data.highlights.slice(0, 3),
  };
}
