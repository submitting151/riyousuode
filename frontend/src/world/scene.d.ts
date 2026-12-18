export type Phase = "night" | "warm" | "dusk";
export type Road = { items: { id: string; colors: string[] }[]; palette: string[]; tint: string };
export function mountScene(
  root: HTMLElement,
  select: (target: string) => void,
  onUnavailable: () => void,
  arrived: (id: number) => void,
): {
  update(state: {
    phase: Phase;
    harbour: boolean;
    emotion: string;
    colors: string[];
    heart: string[];
    roads: Record<string, Road>;
    active: string;
    beacon: boolean;
    forms: ReturnType<typeof import("./atlas").describe>["form"][];
    palettes: string[][];
    crystals: boolean;
  }): void;
  zoom(n: number): void;
  angle(mode: number): void;
  navigate(to: number, connected?: boolean): void;
  dispose(): void;
};
