import { env } from "cloudflare:workers";
import { isDifficulty, offsets, puzzles } from "../../../lib/puzzles";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const difficulty = new URL(req.url).searchParams.get("difficulty") ?? "easy";
  if (!isDifficulty(difficulty)) return Response.json({ error: "Invalid difficulty" }, { status: 400 });
  const offset = offsets[difficulty];
  try {
    const result = await env.DB.prepare("SELECT position - ? AS position, value FROM cells WHERE position >= ? AND position < ?")
      .bind(offset, offset, offset + 81).all();
    return Response.json({ cells: result.results }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Board is temporarily unavailable." }, { status: 503 }); }
}

export async function POST(req: Request) {
  try {
    const { position, value, difficulty = "easy" } = await req.json() as { position: number; value: number; difficulty?: unknown };
    if (!isDifficulty(difficulty) || !Number.isInteger(position) || position < 0 || position > 80 || puzzles[difficulty][position] !== "0" || !Number.isInteger(value) || value < 0 || value > 9)
      return Response.json({ error: "Invalid move" }, { status: 400 });
    const key = offsets[difficulty] + position;
    if (value === 0) await env.DB.prepare("DELETE FROM cells WHERE position = ?").bind(key).run();
    else await env.DB.prepare("INSERT INTO cells (position,value) VALUES (?,?) ON CONFLICT(position) DO UPDATE SET value=excluded.value").bind(key, value).run();
    return Response.json({ ok: true });
  } catch { return Response.json({ error: "Could not save move" }, { status: 503 }); }
}
