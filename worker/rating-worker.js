// Project Orbit – Sterne-Bewertung (Cloudflare Worker)
//
// GET  /rating          -> { count, average, mine }
// POST /rating {stars}  -> gibt/ändert die eigene Stimme (1–5)
//
// Gespeichert wird pro Stimme nur ein gekürzter, gesalzener Hash der
// IP-Adresse (16 Hex-Zeichen) und die Sternzahl. Die IP selbst wird nicht
// gespeichert. Das Salz liegt als Secret SALT im Worker.

const ORIGINS = [
  "https://bossxbaby.github.io",
  "http://localhost:8765",
  "http://127.0.0.1:8765",
];

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const allowed = ORIGINS.includes(origin);
    const cors = {
      "Access-Control-Allow-Origin": allowed ? origin : ORIGINS[0],
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const url = new URL(req.url);
    if (url.pathname !== "/rating") return json({ error: "not_found" }, 404, cors);

    const voter = await voterKey(req, env);

    if (req.method === "GET") {
      const agg = await readAgg(env);
      const mine = Number(await env.RATINGS.get(voter)) || 0;
      return json({ ...summary(agg), mine }, 200, { ...cors, "Cache-Control": "no-store" });
    }

    if (req.method === "POST") {
      if (!allowed) return json({ error: "forbidden" }, 403, cors);
      let stars;
      try { stars = (await req.json()).stars; } catch { /* ungültiger Body */ }
      if (!Number.isInteger(stars) || stars < 1 || stars > 5) return json({ error: "invalid" }, 400, cors);

      const prev = Number(await env.RATINGS.get(voter)) || 0;
      const agg = await readAgg(env);
      if (prev) agg.dist[prev - 1] = Math.max(0, agg.dist[prev - 1] - 1);
      agg.dist[stars - 1] += 1;

      await env.RATINGS.put(voter, String(stars));
      await env.RATINGS.put("agg", JSON.stringify(agg));
      return json({ ...summary(agg), mine: stars }, 200, { ...cors, "Cache-Control": "no-store" });
    }

    return json({ error: "method" }, 405, cors);
  },
};

async function voterKey(req, env) {
  const ip = req.headers.get("CF-Connecting-IP") || "unknown";
  const data = new TextEncoder().encode(ip + "|" + (env.SALT || ""));
  const digest = await crypto.subtle.digest("SHA-256", data);
  const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return "v:" + hex.slice(0, 16);
}

async function readAgg(env) {
  try {
    const agg = JSON.parse(await env.RATINGS.get("agg"));
    if (agg && Array.isArray(agg.dist) && agg.dist.length === 5) return agg;
  } catch { /* noch keine Daten */ }
  return { dist: [0, 0, 0, 0, 0] };
}

function summary(agg) {
  const count = agg.dist.reduce((a, b) => a + b, 0);
  const sum = agg.dist.reduce((a, n, i) => a + n * (i + 1), 0);
  return { count, average: count ? Math.round((sum / count) * 10) / 10 : 0 };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });
}
