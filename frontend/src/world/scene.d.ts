type SceneMemory = { id: string; island: number; color: string };
type Target = "tree" | "mood" | "core" | `ball:${string}` | `island:${number}`;
export function mountScene(
  root: HTMLElement,
  select: (target: Target) => void,
  onUnavailable: () => void,
): {
  update(records: SceneMemory[]): void;
  zoom(amount: number): void;
  home(): void;
  dispose(): void;
};
