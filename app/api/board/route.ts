import { env } from "cloudflare:workers";
export const dynamic = "force-dynamic";
const puzzle = "530070000600195000098000060800060003400803001700020006060000280000419005000080079";
export async function GET() {
  try {
    const result = await env.DB.prepare("SELECT position, value FROM cells").all();
    return Response.json({cells: result.results}, {headers: {"Cache-Control":"no-store"}});
  } catch { return Response.json({error:"Board is temporarily unavailable."},{status:503}); }
}
export async function POST(req: Request) {
  try {
    const {position,value} = await req.json() as {position:number,value:number};
    if (!Number.isInteger(position) || position < 0 || position > 80 || puzzle[position] !== "0" || !Number.isInteger(value) || value < 0 || value > 9) return Response.json({error:"Invalid move"}, {status:400});
    if (value === 0) await env.DB.prepare("DELETE FROM cells WHERE position = ?").bind(position).run();
    else await env.DB.prepare("INSERT INTO cells (position,value) VALUES (?,?) ON CONFLICT(position) DO UPDATE SET value=excluded.value").bind(position,value).run();
    return Response.json({ok:true});
  } catch { return Response.json({error:"Could not save move"}, {status:503}); }
}
