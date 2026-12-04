export const puzzles = {
  easy: "530070000600195000098000060800060003400803001700020006060000280000419005000080079",
  moderate: "000260701680070090190004500820100040004602900050003028009300074040050036703018000",
  hard: "000000907000420180000705026100904000050000040000507009920108000034059000507000000",
} as const;

export type Difficulty = keyof typeof puzzles;
export function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === "string" && Object.hasOwn(puzzles, value);
}
export const offsets: Record<Difficulty, number> = { easy: 0, moderate: 81, hard: 162 };
