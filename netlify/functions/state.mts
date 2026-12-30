import type { Config, Context } from "@netlify/functions";
import { getDatabase } from "@netlify/database";

const db = getDatabase();

function sanitizeRoom(raw: string | null | undefined): string {
  const clean = (raw || "HOME2").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16);
  return clean || "HOME2";
}

function mergeState(existing: any, incoming: any, patch: any) {
  if (!existing) return incoming;
  const merged = structuredClone(existing);
  merged.updatedAt = Math.max(Number(existing.updatedAt || 0), Number(incoming.updatedAt || 0)) + 1;

  if (patch && typeof patch === "object") {
    merged.characters = merged.characters || {};
    if (patch.bothCharacters && typeof patch.bothCharacters === "object") {
      if (patch.bothCharacters.him) merged.characters.him = patch.bothCharacters.him;
      if (patch.bothCharacters.her) merged.characters.her = patch.bothCharacters.her;
    } else if ((patch.actor === "him" || patch.actor === "her") && patch.character) {
      merged.characters[patch.actor] = patch.character;
    }
    const keys = [
      "lighting",
      "plants",
      "notes",
      "feed",
      "tvPlaying",
      "tvMode",
      "tvReelIndex",
      "vinylPlaying",
      "sharedLinks",
      "candleLit",
      "floorLampOn",
      "bedLampOn",
      "mealType",
      "mealCustomName",
      "hasBouquet",
      "treeLightsOn",
      "gifts",
      "cat",
      "loveScore",
      "anniversaryDate",
      "lastCompliment",
      "lastEvent",
    ];
    for (const k of keys) {
      if (k in patch) merged[k] = patch[k];
    }
    return merged;
  }
  return incoming;
}

export default async (req: Request, _context: Context) => {
  const url = new URL(req.url);

  if (req.method === "GET") {
    const room = sanitizeRoom(url.searchParams.get("room"));
    const rows = await db.sql<{ state: unknown }>`
      SELECT state FROM apartments WHERE room_code = ${room} LIMIT 1
    `;
    const state = rows[0]?.state ?? null;
    return Response.json(
      { roomCode: room, state },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  if (req.method === "POST") {
    const body = (await req.json()) as { roomCode?: string; state?: any; patch?: any };
    const room = sanitizeRoom(body.roomCode || url.searchParams.get("room"));
    if (!body.state || typeof body.state !== "object") {
      return Response.json({ error: "Missing state" }, { status: 400 });
    }

    const existingRows = await db.sql<{ state: any }>`
      SELECT state FROM apartments WHERE room_code = ${room} LIMIT 1
    `;
    const merged = mergeState(existingRows[0]?.state ?? null, body.state, body.patch);

    await db.sql`
      INSERT INTO apartments (room_code, state, updated_at)
      VALUES (${room}, ${JSON.stringify(merged)}::jsonb, NOW())
      ON CONFLICT (room_code)
      DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()
    `;

    return Response.json(
      { roomCode: room, state: merged },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/state",
};
