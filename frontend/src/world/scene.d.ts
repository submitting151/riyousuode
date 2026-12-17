export type Phase = "night" | "warm" | "dusk";
export function mountScene(
  root: HTMLElement,
  select: (target: string) => void,
  onUnavailable: () => void,
): {
  update(state: {
    phase: Phase;
    emotion: string;
    color: string;
    heart: string;
    records: { id: string; color: string }[];
    beacon: boolean;
    mill: boolean;
    crystals: boolean;
  }): void;
  zoom(amount: number): void;
  home(): void;
  dispose(): void;
};
