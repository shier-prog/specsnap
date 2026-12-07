/**
 * Free Cloudflare Worker Proxy for Creem License Key Activation (100,000 req/day free).
 * Keeps your `CREEM_API_KEY` secret on the server so it is never exposed in the Chrome extension.
 *
 * Setup:
 * 1. Create a Worker in Cloudflare Dashboard (or `npx wrangler deploy`).
 * 2. Add environment secret `CREEM_API_KEY` (from Creem Dashboard -> Developers -> API Keys).
 * 3. Optional: set `CREEM_API_BASE` to `https://test-api.creem.io/v1` for test mode,
 *    or leave unset to default to production `https://api.creem.io/v1`.
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== "POST") {
      return json({ ok: false, error: "Method not allowed" }, 405);
    }

    if (!env.CREEM_API_KEY) {
      return json({ ok: false, error: "Server missing CREEM_API_KEY secret" }, 500);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: "Invalid JSON body" }, 400);
    }

    const key = String(body?.key || "").trim();
    const instanceName = String(body?.instance_name || "SpecSnap Chrome Extension").slice(0, 80);
    if (!key) {
      return json({ ok: false, error: "Missing license key" }, 400);
    }

    const baseUrl = (env.CREEM_API_BASE || "https://api.creem.io/v1").replace(/\/$/, "");
    const creemRes = await fetch(`${baseUrl}/licenses/activate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": env.CREEM_API_KEY
      },
      body: JSON.stringify({ key, instance_name: instanceName })
    });

    const data = await creemRes.json().catch(() => ({}));
    if (!creemRes.ok || data.status === "disabled" || data.status === "expired") {
      return json(
        {
          ok: false,
          error: data.message || "License key is invalid or inactive."
        },
        400
      );
    }

    const instanceId =
      data.instance?.id ||
      (Array.isArray(data.instance) && data.instance[0]?.id) ||
      data.id ||
      "";

    return json({
      ok: true,
      status: data.status || "active",
      instanceId
    });
  }
};

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS_HEADERS
    }
  });
}
