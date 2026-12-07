/**
 * Reusable Gumroad License Key Verifier for Chrome Extensions (Zero Backend Required).
 *
 * Setup:
 * 1. Create a Gumroad product with "Generate a unique license key per sale" enabled.
 * 2. Replace `productId` and `checkoutUrl` below with your real Gumroad values.
 */

export const GUMROAD_CONFIG = {
  // Replace with your Gumroad Product ID (from Gumroad product settings -> Share / API)
  productId: "YOUR_GUMROAD_PRODUCT_ID",
  // Replace with your public Gumroad checkout URL
  checkoutUrl: "https://gumroad.com/l/specsnap-pro",
  priceLabel: "$15 one-time",
  verifyEndpoint: "https://api.gumroad.com/v2/licenses/verify"
};

export const STORAGE_KEYS = {
  license: "specsnap_pro_license",
  template: "specsnap_ticket_template"
};

/**
 * Verify a Gumroad license key directly against Gumroad's public Licenses API.
 * @param {string} licenseKey
 * @param {typeof fetch} [fetchImpl]
 * @param {object} [config]
 */
export async function verifyGumroadLicense(
  licenseKey,
  fetchImpl = globalThis.fetch,
  config = GUMROAD_CONFIG
) {
  const cleanedKey = String(licenseKey || "").trim();
  if (!cleanedKey) {
    return { ok: false, error: "Please enter a valid license key." };
  }

  if (!config.productId || config.productId === "YOUR_GUMROAD_PRODUCT_ID") {
    return {
      ok: false,
      error:
        "Gumroad productId is not configured yet. Update GUMROAD_CONFIG.productId in src/lib/license.js."
    };
  }

  try {
    const body = new URLSearchParams({
      product_id: config.productId,
      license_key: cleanedKey,
      increment_uses_count: "false"
    });

    const res = await fetchImpl(config.verifyEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: body.toString()
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      return {
        ok: false,
        error: data.message || "Invalid license key. Please double-check your Gumroad email."
      };
    }

    const purchase = data.purchase || {};
    if (purchase.refunded || purchase.chargebacked) {
      return {
        ok: false,
        error: "This license key has been refunded and is no longer active."
      };
    }

    return {
      ok: true,
      license: {
        key: cleanedKey,
        email: purchase.email || "",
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
