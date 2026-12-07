/**
 * Reusable Creem License Key Verifier for Chrome Extensions.
 *
 * Security design:
 * Creem's /v1/licenses/activate API requires your secret `x-api-key`.
 * Never ship your Creem API key inside a Chrome extension!
 * Instead, deploy `worker/creem-license-proxy.js` on Cloudflare Workers (free tier: 100k req/day)
 * and set `verifyEndpoint` below to your Worker URL.
 */

export const LICENSE_CONFIG = {
  provider: "creem",
  productId: "prod_3MrCQU7ZgjCAOlXFvCflSC",
  checkoutUrl: "https://www.creem.io/product/prod_3MrCQU7ZgjCAOlXFvCflSC",
  priceLabel: "$15 one-time",
  // Replace with your deployed Cloudflare Worker URL (see worker/creem-license-proxy.js)
  verifyEndpoint: "https://specsnap-license.YOUR_SUBDOMAIN.workers.dev/activate"
};

// Backwards-compatible alias for templates/scripts
export const GUMROAD_CONFIG = LICENSE_CONFIG;

export const STORAGE_KEYS = {
  license: "specsnap_pro_license",
  template: "specsnap_ticket_template"
};

/**
 * Activate & verify a Creem license key via your Cloudflare Worker proxy.
 * @param {string} licenseKey
 * @param {typeof fetch} [fetchImpl]
 * @param {object} [config]
 */
export async function verifyLicenseKey(
  licenseKey,
  fetchImpl = globalThis.fetch,
  config = LICENSE_CONFIG
) {
  const cleanedKey = String(licenseKey || "").trim();
  if (!cleanedKey) {
    return { ok: false, error: "Please enter a valid license key." };
  }

  if (!config.verifyEndpoint || config.verifyEndpoint.includes("YOUR_SUBDOMAIN")) {
    return {
      ok: false,
      error:
        "License verifier endpoint is not configured yet. Deploy worker/creem-license-proxy.js and set LICENSE_CONFIG.verifyEndpoint."
    };
  }

  try {
    const res = await fetchImpl(config.verifyEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        key: cleanedKey,
        instance_name: "SpecSnap Chrome Extension"
      })
    });

    const data = await res.json();

    if (!res.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || "Invalid or inactive license key. Please double-check your Creem receipt."
      };
    }

    return {
      ok: true,
      license: {
        key: cleanedKey,
        instanceId: data.instanceId || "",
        status: data.status || "active",
        verifiedAt: new Date().toISOString(),
        isPro: true
      }
    };
  } catch (err) {
    return {
      ok: false,
      error: `Network error verifying license: ${err?.message || "unknown error"}`
    };
  }
}

export const verifyGumroadLicense = verifyLicenseKey;
