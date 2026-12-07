/**
 * SpecSnap Core — Pure CSS extraction, ticket Markdown formatting, and A/B style diffing.
 * Zero external dependencies. Runs identically in Chrome MV3 and Node test runner.
 */

export const CURATED_PROPERTIES = [
  { key: "fontFamily", label: "Font Family", group: "Typography" },
  { key: "fontSize", label: "Font Size", group: "Typography" },
  { key: "fontWeight", label: "Font Weight", group: "Typography" },
  { key: "lineHeight", label: "Line Height", group: "Typography" },
  { key: "letterSpacing", label: "Letter Spacing", group: "Typography" },
  { key: "color", label: "Text Color", group: "Typography", isColor: true },
  { key: "textAlign", label: "Text Align", group: "Typography" },
  { key: "display", label: "Display", group: "Layout & Spacing" },
  { key: "width", label: "Width", group: "Layout & Spacing" },
  { key: "height", label: "Height", group: "Layout & Spacing" },
  { key: "padding", label: "Padding", group: "Layout & Spacing" },
  { key: "margin", label: "Margin", group: "Layout & Spacing" },
  { key: "gap", label: "Gap", group: "Layout & Spacing" },
  { key: "backgroundColor", label: "Background", group: "Surface & Border", isColor: true },
  { key: "border", label: "Border", group: "Surface & Border" },
  { key: "borderRadius", label: "Border Radius", group: "Surface & Border" },
  { key: "boxShadow", label: "Box Shadow", group: "Surface & Border" },
  { key: "opacity", label: "Opacity", group: "Surface & Border" }
];

export const DEFAULT_IGNORE_VALUES = {
  letterSpacing: ["normal", "0px"],
  gap: ["normal", "0px"],
  border: ["0px none rgb(0, 0, 0)", "none"],
  borderRadius: ["0px"],
  boxShadow: ["none"],
  opacity: ["1"]
};

/**
 * Convert CSS rgb()/rgba() strings into crisp HEX (or "transparent" when alpha === 0).
 */
export function rgbToHex(input) {
  if (!input || typeof input !== "string") return "";
  const trimmed = input.trim();
  if (trimmed === "transparent") return "transparent";

  const match = trimmed.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([\d.]+))?\s*\)$/i
  );
  if (!match) return trimmed;

  const r = Math.min(255, Number(match[1]));
  const g = Math.min(255, Number(match[2]));
  const b = Math.min(255, Number(match[3]));
  const a = match[4] !== undefined ? Number(match[4]) : 1;

  if (a === 0) return "transparent";

  const toHex = (n) => n.toString(16).padStart(2, "0").toUpperCase();
  const base = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  if (a < 1) {
    return `${base} (${Math.round(a * 100)}%)`;
  }
  return base;
}

/**
 * Round pixel values like "15.998px" -> "16px" or "14.5px" -> "14.5px".
 */
export function normalizePx(value) {
  if (!value || typeof value !== "string") return "";
  return value.replace(/(-?\d+\.\d+)px/g, (_, num) => {
    const rounded = Math.round(Number(num) * 10) / 10;
    return `${rounded}px`;
  });
}

/**
 * Format a compact, readable CSS selector for a DOM element.
 */
export function buildCompactSelector(el) {
  if (!el || !el.tagName) return "unknown";
  const tag = el.tagName.toLowerCase();
  if (el.id && typeof el.id === "string") {
    return `${tag}#${el.id}`;
  }
  const classList =
    typeof el.className === "string"
      ? el.className
          .trim()
          .split(/\s+/)
          .filter((c) => c && c.length <= 32)
          .slice(0, 3)
      : [];

  if (classList.length > 0) {
    return `${tag}.${classList.join(".")}`;
  }

  const parent = el.parentElement;
  if (parent && parent.tagName) {
    const pTag = parent.tagName.toLowerCase();
    return `${pTag} > ${tag}`;
  }
  return tag;
}

/**
 * Normalize a single computed style property for clean display.
 */
export function normalizeStyleValue(key, rawValue) {
  if (rawValue === undefined || rawValue === null) return "";
  const str = String(rawValue).trim();
  if (!str) return "";

  if (key === "color" || key === "backgroundColor") {
    return rgbToHex(str);
  }
  if (key === "border") {
    // Collapse "0px none rgb(...)" to "none"
    if (/^0px\s+none/i.test(str)) return "none";
    return normalizePx(str).replace(/rgba?\([^)]+\)/g, (m) => rgbToHex(m));
  }
  if (key === "fontFamily") {
    // Keep first 2 fonts so table stays clean
    const parts = str
      .split(",")
      .map((s) => s.trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean);
    return parts.slice(0, 2).join(", ");
  }
  return normalizePx(str);
}

/**
 * Extract a structured visual spec from a live DOM element.
 */
export function extractElementSpec(el, win = globalThis.window) {
  const cs = win.getComputedStyle(el);
  const rect = el.getBoundingClientRect();

  const rawBorder =
    cs.borderTopWidth && cs.borderTopStyle && cs.borderTopStyle !== "none"
      ? `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`
      : "none";

  const styles = {};
  for (const prop of CURATED_PROPERTIES) {
    const raw = prop.key === "border" ? rawBorder : cs[prop.key];
    styles[prop.key] = normalizeStyleValue(prop.key, raw);
  }

  // Override width/height with actual rendered bounding box for accuracy
  styles.width = `${Math.round(rect.width * 10) / 10}px`;
  styles.height = `${Math.round(rect.height * 10) / 10}px`;

  const rawText = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
  const textPreview = rawText.length > 48 ? `${rawText.slice(0, 45)}...` : rawText;

  return {
    tag: el.tagName ? el.tagName.toLowerCase() : "element",
    selector: buildCompactSelector(el),
    textPreview,
    page: {
      url: win.location ? win.location.href : "",
      title: win.document ? win.document.title : "",
      viewport: {
        width: win.innerWidth || 0,
        height: win.innerHeight || 0,
        dpr: Math.round((win.devicePixelRatio || 1) * 100) / 100
      },
      capturedAt: new Date().toISOString()
    },
    box: {
      width: Math.round(rect.width * 10) / 10,
      height: Math.round(rect.height * 10) / 10,
      x: Math.round(rect.left + (win.scrollX || 0)),
      y: Math.round(rect.top + (win.scrollY || 0))
    },
    styles
  };
}

/**
 * Filter out uninformative default CSS values for cleaner output.
 */
export function getRelevantStyleEntries(styles) {
  return CURATED_PROPERTIES.filter((prop) => {
    const val = styles[prop.key];
    if (!val) return false;
    const ignored = DEFAULT_IGNORE_VALUES[prop.key];
    if (ignored && ignored.includes(val)) return false;
    if (prop.key === "backgroundColor" && val === "transparent") return false;
    return true;
  }).map((prop) => ({
    ...prop,
    value: styles[prop.key]
  }));
}

/**
 * FREE TIER: Clean copyable CSS snippet for quick developer inspection.
 */
export function formatBasicCssSnippet(spec) {
  const toKebab = (s) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  const entries = getRelevantStyleEntries(spec.styles);
  const lines = entries.map((e) => `  ${toKebab(e.key)}: ${e.value};`);
  return `/* ${spec.selector} (${spec.box.width}×${spec.box.height}px) */\n${spec.selector} {\n${lines.join("\n")}\n}`;
}

/**
 * PRO TIER: Ticket-ready Markdown spec for GitHub Issues, Linear, or Jira.
 */
export function formatTicketMarkdown(spec, template = "github") {
  const entries = getRelevantStyleEntries(spec.styles);
  const vp = spec.page.viewport;
  const locationLine = `${vp.width}×${vp.height}px @${vp.dpr}x`;
  const posLine = `x: ${spec.box.x}px, y: ${spec.box.y}px (${spec.box.width}×${spec.box.height}px)`;

  if (template === "jira") {
    const rows = entries.map((e) => `| ${e.label} | \`${e.value}\` |`).join("\n");
    return [
      `h3. Visual Style Spec — \`${spec.selector}\``,
      ``,
      `* *Page:* ${spec.page.url || "N/A"}`,
      `* *Viewport:* ${locationLine}`,
      `* *Position & Size:* ${posLine}`,
      spec.textPreview ? `* *Text:* "${spec.textPreview}"` : null,
      ``,
      `|| Property || Computed Value ||`,
      rows,
      ``,
      `_Captured with SpecSnap_`
    ]
      .filter((line) => line !== null)
      .join("\n");
  }

  if (template === "linear") {
    const rows = entries.map((e) => `| ${e.label} | \`${e.value}\` |`).join("\n");
    return [
      `## Visual Spec: \`${spec.selector}\``,
      ``,
      `**URL:** ${spec.page.url || "N/A"}  `,
      `**Viewport:** \`${locationLine}\` · **Box:** \`${posLine}\``,
      spec.textPreview ? `**Text:** "${spec.textPreview}"` : null,
      ``,
      `| Property | Computed |`,
      `| --- | --- |`,
      rows,
      ``,
      `> Expected behavior: *(describe desired visual change here)*`
    ]
      .filter((line) => line !== null)
      .join("\n");
  }

  // Default: GitHub Issue Markdown
  const rows = entries.map((e) => `| ${e.group} | ${e.label} | \`${e.value}\` |`).join("\n");
  return [
    `### Visual Style Spec: \`${spec.selector}\``,
    ``,
    `- **Page:** ${spec.page.url || "N/A"}`,
    `- **Viewport:** \`${locationLine}\``,
    `- **Element Box:** \`${posLine}\``,
    spec.textPreview ? `- **Text Preview:** "${spec.textPreview}"` : null,
    ``,
    `| Group | Property | Computed Value |`,
    `| :--- | :--- | :--- |`,
    rows,
    ``,
    `#### Notes`,
    `- [ ] Update styles to match design spec`
  ]
    .filter((line) => line !== null)
    .join("\n");
}

/**
 * PRO TIER: Compute visual style differences between Element A and Element B.
 */
export function diffElementSpecs(specA, specB) {
  const diffs = [];
  for (const prop of CURATED_PROPERTIES) {
    const valA = specA.styles[prop.key] || "—";
    const valB = specB.styles[prop.key] || "—";
    if (valA !== valB) {
      diffs.push({
        key: prop.key,
        label: prop.label,
        group: prop.group,
        valueA: valA,
        valueB: valB
      });
    }
  }
  return diffs;
}

/**
 * PRO TIER: Format A/B element style diff into ticket-ready Markdown.
 */
export function formatDiffMarkdown(specA, specB, template = "github") {
  const diffs = diffElementSpecs(specA, specB);
  const vp = specB.page.viewport;
  const vpStr = `${vp.width}×${vp.height}px @${vp.dpr}x`;

  if (diffs.length === 0) {
    return `### Style Diff: \`${specA.selector}\` vs \`${specB.selector}\`\n\nNo visual differences detected across tracked CSS properties (Viewport: \`${vpStr}\`).`;
  }

  if (template === "jira") {
    const rows = diffs
      .map((d) => `| ${d.label} | \`${d.valueA}\` | \`${d.valueB}\` |`)
      .join("\n");
    return [
      `h3. Style Diff: \`${specA.selector}\` vs \`${specB.selector}\``,
      ``,
      `* *Page:* ${specB.page.url || "N/A"}`,
      `* *Viewport:* ${vpStr}`,
      ``,
      `|| Property || Element A (\`${specA.selector}\`) || Element B (\`${specB.selector}\`) ||`,
      rows
    ].join("\n");
  }

  const rows = diffs
    .map((d) => `| ${d.label} | \`${d.valueA}\` | \`${d.valueB}\` |`)
    .join("\n");

  return [
    `### Style Diff: \`${specA.selector}\` vs \`${specB.selector}\``,
    ``,
    `- **Page:** ${specB.page.url || "N/A"}`,
    `- **Viewport:** \`${vpStr}\``,
    `- **Differences Found:** ${diffs.length}`,
    ``,
    `| Property | Element A (\`${specA.selector}\`) | Element B (\`${specB.selector}\`) |`,
    `| :--- | :--- | :--- |`,
    rows
  ].join("\n");
}
