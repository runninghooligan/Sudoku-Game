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
    const { position, value, difficulty = "easy", note = false } = await req.json() as { position: number; value: number; difficulty?: unknown; note?: unknown };
    if (!isDifficulty(difficulty) || !Number.isInteger(position) || position < 0 || position > 80 || puzzles[difficulty][position] !== "0" || !Number.isInteger(value) || value < 0 || value > 9)
      return Response.json({ error: "Invalid move" }, { status: 400 });
    const key = offsets[difficulty] + position;
    if (typeof note !== "boolean" || (note && value === 0)) return Response.json({ error: "Invalid move" }, { status: 400 });
    if (note) {
      const bit = 1 << (value - 1);
      // Negative values encode a candidate bitset; positive values are committed entries.
      const result = await env.DB.prepare("INSERT INTO cells (position, value) VALUES (?, ?) ON CONFLICT(position) DO UPDATE SET value = -((abs(value) | ?) - (abs(value) & ?)) WHERE value <= 0")
        .bind(key, -bit, bit, bit).run();
      if (!result.meta.changes) return Response.json({ error: "Erase the number before adding notes" }, { status: 409 });
      return Response.json({ ok: true });
    }
    if (value === 0) await env.DB.prepare("DELETE FROM cells WHERE position = ?").bind(key).run();
    else await env.DB.prepare("INSERT INTO cells (position,value) VALUES (?,?) ON CONFLICT(position) DO UPDATE SET value=excluded.value").bind(key, value).run();
    return Response.json({ ok: true });
  } catch { return Response.json({ error: "Could not save move" }, { status: 503 }); }
}
