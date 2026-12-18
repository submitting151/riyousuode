export const islands = ["核心记忆", "观星岛", "聚餐岛", "实习岛", "蛋糕岛"];
export const tints = ["#ffdb87", "#7ce8ee", "#ff9e84", "#9db2ff", "#ff9dd7"];
export const stages = { auto: "跟随情绪", night: "星夜", warm: "暖光", dusk: "低谷" };
export const emotions = [
  ["高兴", "#ffda39", "warm", "I'm great", /高兴|开心|喜悦|快乐|幸福|明亮|轻松|兴奋/],
  ["忧伤", "#4898ff", "dusk", "It's okay to feel sad", /忧伤|伤心|难过|悲伤|委屈|悲痛/],
  ["惊恐", "#9349ff", "dusk", "I can pause", /惊恐|恐慌|惊慌|恐惧/],
  ["焦虑", "#ff9919", "dusk", "I'm good, I'm not good enough", /焦虑|焦躁|紧张|不安/],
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
  mill?: boolean;
  crystals?: boolean;
  links?: Record<string, string[]>;
  hidden?: Record<string, string[]>;
  journeys?: Journey[];
};
export type Journal = { entries: Memory[]; memoryIsland?: Preferences };
export const edge = (a: number, b: number) => [a, b].sort().join("-");
export const pairs = islands.flatMap((_, a) => islands.slice(a + 1).map((_, j) => [a, a + j + 1]));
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
// Local suggestions are computed only after an explicit core selection. Legacy island ids remain intact.
function suggest(m: Memory) {
  if (Number.isInteger(m.islandId) && m.islandId! >= 0 && m.islandId! < 4) return m.islandId! + 1;
  const s = [m.one, m.summary, m.text].join(" ");
  if (/蛋糕|生日|甜品|甜点|烘焙|奶茶|咖啡|面包店/.test(s)) return 4;
  if (/聚餐|聚会|一起吃|火锅|聚一聚|晚餐|团圆|餐厅|饭局|烧烤|美食/.test(s)) return 2;
  if (/实习|入职|面试|公司|工作|同事|项目|转正|求职|上班|加班|毕业答辩/.test(s)) return 3;
  if (/第一次|成长|学会|梦想|突破|勇敢|旅行|海边|出游|旅游|考试|录取|毕业|纪念|重要|难忘/.test(s))
    return 1;
  return 0;
}
export function atlas(data: Journal) {
  const p = data.memoryIsland || {};
  const labels = islands.map((name, i) => (i && p.names?.[i - 1]) || name);
  const core = data.entries.find((m) => m.id === p.coreId);
  const links: Record<string, Memory[]> = {};
  const entries = [...data.entries].sort(
    (a, b) => a.date.localeCompare(b.date) || (a.created || "").localeCompare(b.created || ""),
  );
  const suggested = entries.map((m) => (core || Number.isInteger(m.islandId) ? suggest(m) : 0));
  for (const [a, b] of pairs) {
    const k = edge(a, b),
      yes = new Set(p.links?.[k]),
      no = new Set(p.hidden?.[k]);
    links[k] = entries.filter(
      (m, i) => !no.has(m.id) && (yes.has(m.id) || (!a && suggested[i] === b)),
    );
  }
  const harbour = links["0-1"].some((m) =>
    /旅行|海边|出游|旅游/.test([m.one, m.summary, m.text].join(" ")),
  );
  if (harbour && !p.names?.[0]) labels[1] = "远行岛";
  const visible = new Set(Object.values(links).flat());
  if (core) visible.add(core);
  const journeys = p.journeys ?? [
    { name: "成长路线", stops: [0, 1, 2, 4] },
    { name: "实习路线", stops: [0, 3, 2] },
  ];
  return { labels, core, links, journeys, harbour, records: entries.filter((m) => visible.has(m)) };
}
export function associate(p: Preferences, k: string, id: string, on: boolean) {
  for (const attr of ["links", "hidden"] as const) {
    const dict = (p[attr] ??= {});
    const set = new Set(dict[k]);
    if (on === (attr === "links")) set.add(id);
    else set.delete(id);
    dict[k] = Array.from(set);
  }
}
