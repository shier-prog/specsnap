import test from "node:test";
import assert from "node:assert/strict";
import {
  rgbToHex,
  buildCompactSelector,
  formatBasicCssSnippet,
  formatTicketMarkdown,
  diffElementSpecs,
  formatDiffMarkdown
} from "../src/lib/style-spec.js";
import { verifyGumroadLicense } from "../src/lib/license.js";

const sampleSpecA = {
  tag: "button",
  selector: "button.btn-primary",
  textPreview: "Checkout Now",
  page: {
    url: "https://app.example.com/pricing",
    title: "Pricing",
    viewport: { width: 1440, height: 900, dpr: 2 },
    capturedAt: "2026-12-04T00:00:00.000Z"
  },
  box: { width: 142, height: 40, x: 640, y: 420 },
  styles: {
    fontFamily: "Inter, sans-serif",
    fontSize: "14px",
    fontWeight: "600",
    lineHeight: "20px",
    letterSpacing: "normal",
    color: "#FFFFFF",
    textAlign: "center",
    display: "inline-flex",
    width: "142px",
    height: "40px",
    padding: "10px 16px",
    margin: "0px",
    gap: "8px",
    backgroundColor: "#4F46E5",
    border: "none",
    borderRadius: "8px",
    boxShadow: "none",
    opacity: "1"
  }
};

const sampleSpecB = {
  ...sampleSpecA,
  selector: "button.btn-secondary",
  styles: {
    ...sampleSpecA.styles,
    fontSize: "16px",
    color: "#0F172A",
    backgroundColor: "#E2E8F0"
  }
};

test("rgbToHex converts rgb, rgba, and transparent correctly", () => {
  assert.equal(rgbToHex("rgb(79, 70, 229)"), "#4F46E5");
  assert.equal(rgbToHex("rgba(0, 0, 0, 0)"), "transparent");
  assert.equal(rgbToHex("rgba(15, 23, 42, 0.5)"), "#0F172A (50%)");
});

test("buildCompactSelector prioritizes id then classes", () => {
  assert.equal(buildCompactSelector({ tagName: "BUTTON", id: "pay-now", className: "a b" }), "button#pay-now");
  assert.equal(
    buildCompactSelector({ tagName: "DIV", id: "", className: "card p-4 shadow extra" }),
    "div.card.p-4.shadow"
  );
});

test("formatBasicCssSnippet outputs clean CSS block", () => {
  const css = formatBasicCssSnippet(sampleSpecA);
  assert.match(css, /button\.btn-primary \{/);
  assert.match(css, /font-size: 14px;/);
  assert.match(css, /background-color: #4F46E5;/);
});

test("formatTicketMarkdown supports GitHub, Linear, and Jira templates", () => {
  const gh = formatTicketMarkdown(sampleSpecA, "github");
  assert.match(gh, /### Visual Style Spec: `button\.btn-primary`/);
  assert.match(gh, /1440×900px @2x/);

  const linear = formatTicketMarkdown(sampleSpecA, "linear");
  assert.match(linear, /## Visual Spec: `button\.btn-primary`/);

  const jira = formatTicketMarkdown(sampleSpecA, "jira");
  assert.match(jira, /h3\. Visual Style Spec/);
  assert.match(jira, /\|\| Property \|\| Computed Value \|\|/);
});

test("diffElementSpecs and formatDiffMarkdown capture only changed properties", () => {
  const diffs = diffElementSpecs(sampleSpecA, sampleSpecB);
  assert.equal(diffs.length, 3);
  assert.deepEqual(
    diffs.map((d) => d.key),
    ["fontSize", "color", "backgroundColor"]
  );

  const md = formatDiffMarkdown(sampleSpecA, sampleSpecB, "github");
  assert.match(md, /Differences Found:\*\* 3/);
  assert.match(md, /#4F46E5/);
  assert.match(md, /#E2E8F0/);
});

test("verifyGumroadLicense handles valid, refunded, and unconfigured states", async () => {
  const unconfigured = await verifyGumroadLicense("KEY-123", async () => {
    throw new Error("should not fetch");
  });
  assert.equal(unconfigured.ok, false);

  const mockValidFetch = async () => ({
    ok: true,
    json: async () => ({
      success: true,
      purchase: { email: "dev@example.com", refunded: false, chargebacked: false }
    })
  });

  const valid = await verifyGumroadLicense("KEY-VALID", mockValidFetch, {
    productId: "prod_123",
    verifyEndpoint: "https://api.gumroad.com/v2/licenses/verify"
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.license.isPro, true);
  assert.equal(valid.license.email, "dev@example.com");

  const mockRefundedFetch = async () => ({
    ok: true,
    json: async () => ({
      success: true,
      purchase: { email: "dev@example.com", refunded: true }
    })
  });

  const refunded = await verifyGumroadLicense("KEY-REFUND", mockRefundedFetch, {
    productId: "prod_123",
    verifyEndpoint: "https://api.gumroad.com/v2/licenses/verify"
  });
  assert.equal(refunded.ok, false);
});
