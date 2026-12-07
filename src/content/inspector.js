(() => {
  // Prevent duplicate listeners when re-injected via chrome.scripting.executeScript
  if (window.__SPECSNAP_INSTALLED__) return;
  window.__SPECSNAP_INSTALLED__ = true;

  let corePromise = null;
  function loadCore() {
    if (!corePromise) {
      corePromise = import(chrome.runtime.getURL("src/lib/style-spec.js"));
    }
    return corePromise;
  }

  let active = false;
  let picking = false;
  let hostEl = null;
  let shadow = null;
  let highlightEl = null;
  let tooltipEl = null;
  let panelEl = null;

  let appState = {
    isPro: false,
    template: "github",
    checkoutUrl: "https://www.creem.io/product/prod_3MrCQU7ZgjCAOlXFvCflSC",
    priceLabel: "$15 one-time"
  };

  let currentSpec = null;
  let pinnedSpecA = null;
  let compareMode = false;

  async function refreshState() {
    try {
      const res = await chrome.runtime.sendMessage({ type: "GET_STATE" });
      if (res && res.ok && res.state) {
        appState = res.state;
      }
    } catch (_) {
      // ignore if background is sleeping
    }
  }

  function ensureUI() {
    if (hostEl) return;

    hostEl = document.createElement("div");
    hostEl.id = "specsnap-root";
    hostEl.style.all = "initial";
    hostEl.style.position = "fixed";
    hostEl.style.top = "0";
    hostEl.style.left = "0";
    hostEl.style.width = "0";
    hostEl.style.height = "0";
    hostEl.style.zIndex = "2147483647";
    document.documentElement.appendChild(hostEl);

    shadow = hostEl.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
      * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
      .ss-highlight {
        position: fixed;
        pointer-events: none;
        border: 2px solid #4F46E5;
        background: rgba(79, 70, 229, 0.12);
        border-radius: 3px;
        transition: all 0.05s ease-out;
        display: none;
      }
      .ss-tooltip {
        position: fixed;
        pointer-events: none;
        background: #0F172A;
        color: #F8FAFC;
        font-size: 11px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        padding: 4px 8px;
        border-radius: 5px;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
        border: 1px solid rgba(148, 163, 184, 0.25);
        white-space: nowrap;
        display: none;
      }
      .ss-panel {
        position: fixed;
        top: 16px;
        right: 16px;
        width: 340px;
        max-height: calc(100vh - 32px);
        overflow-y: auto;
        background: #0F172A;
        color: #F8FAFC;
        border: 1px solid rgba(148, 163, 184, 0.25);
        border-radius: 12px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
        padding: 14px;
        font-size: 12px;
        display: none;
      }
      .ss-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
      }
      .ss-brand {
        display: flex;
        align-items: center;
        gap: 6px;
        font-weight: 700;
        font-size: 13px;
      }
      .ss-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 6px;
        border-radius: 999px;
        background: rgba(79, 70, 229, 0.25);
        color: #A5B4FC;
        border: 1px solid rgba(129, 140, 248, 0.35);
      }
      .ss-badge.pro {
        background: rgba(16, 185, 129, 0.2);
        color: #6EE7B7;
        border-color: rgba(52, 211, 153, 0.4);
      }
      .ss-close {
        background: transparent;
        border: none;
        color: #94A3B8;
        cursor: pointer;
        font-size: 16px;
        line-height: 1;
        padding: 2px 6px;
        border-radius: 6px;
      }
      .ss-close:hover { background: rgba(148, 163, 184, 0.15); color: #F8FAFC; }
      .ss-meta {
        background: #1E293B;
        border-radius: 8px;
        padding: 8px 10px;
        margin-bottom: 10px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        color: #CBD5E1;
        word-break: break-all;
      }
      .ss-meta-sub { color: #94A3B8; margin-top: 3px; font-size: 10.5px; }
      .ss-list {
        display: grid;
        grid-template-columns: 1fr;
        gap: 4px;
        margin-bottom: 12px;
        max-height: 220px;
        overflow-y: auto;
        padding-right: 2px;
      }
      .ss-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 4px 6px;
        border-radius: 6px;
        background: rgba(30, 41, 59, 0.55);
      }
      .ss-key { color: #94A3B8; font-size: 11px; }
      .ss-val {
        color: #F1F5F9;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        display: flex;
        align-items: center;
        gap: 5px;
        text-align: right;
        word-break: break-all;
      }
      .ss-swatch {
        width: 10px;
        height: 10px;
        border-radius: 3px;
        border: 1px solid rgba(255, 255, 255, 0.35);
        flex-shrink: 0;
      }
      .ss-templates {
        display: flex;
        gap: 6px;
        margin-bottom: 10px;
      }
      .ss-tpl {
        flex: 1;
        padding: 5px 6px;
        font-size: 11px;
        border-radius: 6px;
        border: 1px solid rgba(148, 163, 184, 0.25);
        background: #1E293B;
        color: #CBD5E1;
        cursor: pointer;
      }
      .ss-tpl.active {
        background: #4F46E5;
        border-color: #6366F1;
        color: #FFFFFF;
        font-weight: 600;
      }
      .ss-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .ss-btn {
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid rgba(148, 163, 184, 0.25);
        background: #1E293B;
        color: #F8FAFC;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        text-align: center;
      }
      .ss-btn:hover { background: #334155; }
      .ss-btn.primary {
        background: #4F46E5;
        border-color: #6366F1;
        color: #FFFFFF;
      }
      .ss-btn.primary:hover { background: #4338CA; }
      .ss-btn.full { grid-column: 1 / -1; }
      .ss-status {
        margin-top: 8px;
        font-size: 11px;
        color: #38BDF8;
        min-height: 16px;
      }
      .ss-upsell {
        margin-top: 8px;
        padding: 8px 10px;
        border-radius: 8px;
        background: rgba(79, 70, 229, 0.16);
        border: 1px solid rgba(129, 140, 248, 0.35);
        font-size: 11px;
        color: #E2E8F0;
        line-height: 1.45;
      }
      .ss-upsell a {
        color: #38BDF8;
        font-weight: 600;
        text-decoration: underline;
      }
      .ss-banner {
        background: rgba(56, 189, 248, 0.14);
        border: 1px solid rgba(56, 189, 248, 0.35);
        color: #BAE6FD;
        padding: 6px 8px;
        border-radius: 6px;
        font-size: 11px;
        margin-bottom: 10px;
      }
    `;
    shadow.appendChild(style);

    highlightEl = document.createElement("div");
    highlightEl.className = "ss-highlight";
    shadow.appendChild(highlightEl);

    tooltipEl = document.createElement("div");
    tooltipEl.className = "ss-tooltip";
    shadow.appendChild(tooltipEl);

    panelEl = document.createElement("div");
    panelEl.className = "ss-panel";
    shadow.appendChild(panelEl);
  }

  function isOwnElement(el) {
    return el === hostEl || (hostEl && hostEl.contains(el));
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    }
  }

  function setStatus(msg) {
    const el = panelEl && panelEl.querySelector(".ss-status");
    if (el) el.textContent = msg;
  }

  function renderPanel(core) {
    if (!panelEl) return;
    panelEl.style.display = "block";

    if (!currentSpec) {
      panelEl.innerHTML = `
        <div class="ss-header">
          <div class="ss-brand">SpecSnap <span class="ss-badge ${appState.isPro ? "pro" : ""}">${appState.isPro ? "PRO" : "FREE"}</span></div>
          <button class="ss-close" title="Close (ESC)">×</button>
        </div>
        <div class="ss-banner">
          ${compareMode && pinnedSpecA
            ? `Compare mode: Click <b>Element B</b> to diff against <code>${escapeHtml(pinnedSpecA.selector)}</code>.`
            : "Hover any element on the page and click to capture its visual spec."}
        </div>
        <div class="ss-status">Press ESC anytime to exit inspector.</div>
      `;
      panelEl.querySelector(".ss-close").addEventListener("click", stopInspector);
      return;
    }

    const entries = core.getRelevantStyleEntries(currentSpec.styles);
    const vp = currentSpec.page.viewport;
    const rowsHtml = entries
      .map((e) => {
        const swatch =
          e.isColor && e.value.startsWith("#")
            ? `<span class="ss-swatch" style="background:${escapeHtml(e.value.split(" ")[0])}"></span>`
            : "";
        return `<div class="ss-row"><span class="ss-key">${escapeHtml(e.label)}</span><span class="ss-val">${swatch}${escapeHtml(e.value)}</span></div>`;
      })
      .join("");

    const diffReady = compareMode && pinnedSpecA && currentSpec;

    panelEl.innerHTML = `
      <div class="ss-header">
        <div class="ss-brand">SpecSnap <span class="ss-badge ${appState.isPro ? "pro" : ""}">${appState.isPro ? "PRO" : "FREE"}</span></div>
        <button class="ss-close" title="Close (ESC)">×</button>
      </div>
      ${
        pinnedSpecA
          ? `<div class="ss-banner">Pinned A: <code>${escapeHtml(pinnedSpecA.selector)}</code>${diffReady ? " · Ready to copy A/B diff" : ""}</div>`
          : ""
      }
      <div class="ss-meta">
        <div>${escapeHtml(currentSpec.selector)}</div>
        <div class="ss-meta-sub">${currentSpec.box.width}×${currentSpec.box.height}px · Viewport ${vp.width}×${vp.height} @${vp.dpr}x</div>
      </div>
      <div class="ss-list">${rowsHtml}</div>
      <div class="ss-templates">
        ${["github", "linear", "jira"]
          .map(
            (t) =>
              `<button class="ss-tpl ${appState.template === t ? "active" : ""}" data-tpl="${t}">${t.charAt(0).toUpperCase() + t.slice(1)}</button>`
          )
          .join("")}
      </div>
      <div class="ss-actions">
        <button class="ss-btn" data-action="copy-css">Copy CSS</button>
        <button class="ss-btn primary" data-action="copy-ticket">${appState.isPro ? "Copy Ticket MD" : "🔒 Ticket MD"}</button>
        <button class="ss-btn" data-action="compare">${diffReady ? "Copy A/B Diff" : appState.isPro ? "Compare A/B" : "🔒 Compare A/B"}</button>
        <button class="ss-btn" data-action="pick">Pick Another</button>
      </div>
      <div class="ss-status"></div>
      <div class="ss-upsell-slot"></div>
    `;

    panelEl.querySelector(".ss-close").addEventListener("click", stopInspector);

    panelEl.querySelectorAll(".ss-tpl").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const tpl = btn.dataset.tpl;
        appState.template = tpl;
        await chrome.runtime.sendMessage({ type: "SET_TEMPLATE", template: tpl });
        renderPanel(core);
        setStatus(`Template switched to ${tpl.toUpperCase()}.`);
      });
    });

    panelEl.querySelector('[data-action="copy-css"]').addEventListener("click", async () => {
      const css = core.formatBasicCssSnippet(currentSpec);
      await copyText(css);
      setStatus("Copied CSS snippet to clipboard.");
    });

    panelEl.querySelector('[data-action="copy-ticket"]').addEventListener("click", async () => {
      if (!appState.isPro) {
        showUpsell("Ticket-ready Markdown (GitHub / Linear / Jira) is a Pro feature.");
        return;
      }
      const md = core.formatTicketMarkdown(currentSpec, appState.template);
      await copyText(md);
      setStatus(`Copied ${appState.template.toUpperCase()} ticket Markdown!`);
    });

    panelEl.querySelector('[data-action="compare"]').addEventListener("click", async () => {
      if (!appState.isPro) {
        showUpsell("A/B Element Style Diff is a Pro feature.");
        return;
      }
      if (diffReady) {
        const md = core.formatDiffMarkdown(pinnedSpecA, currentSpec, appState.template);
        await copyText(md);
        setStatus("Copied A/B style diff Markdown!");
      } else {
        pinnedSpecA = currentSpec;
        compareMode = true;
        currentSpec = null;
        picking = true;
        renderPanel(core);
      }
    });

    panelEl.querySelector('[data-action="pick"]').addEventListener("click", () => {
      currentSpec = null;
      pinnedSpecA = null;
      compareMode = false;
      picking = true;
      renderPanel(core);
    });
  }

  function showUpsell(reason) {
    const slot = panelEl && panelEl.querySelector(".ss-upsell-slot");
    if (!slot) return;
    slot.innerHTML = `
      <div class="ss-upsell">
        <strong>${escapeHtml(reason)}</strong><br/>
        Unlock lifetime Pro (${escapeHtml(appState.priceLabel)}) via
        <a href="${escapeHtml(appState.checkoutUrl)}" target="_blank" rel="noopener noreferrer">Checkout</a>,
        then paste your License Key in the SpecSnap toolbar popup.
      </div>
    `;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function onMouseMove(e) {
    if (!active || !picking) return;
    const target = e.target;
    if (!target || isOwnElement(target)) return;

    const rect = target.getBoundingClientRect();
    highlightEl.style.display = "block";
    highlightEl.style.top = `${rect.top}px`;
    highlightEl.style.left = `${rect.left}px`;
    highlightEl.style.width = `${rect.width}px`;
    highlightEl.style.height = `${rect.height}px`;

    const tag = target.tagName.toLowerCase();
    const label = `${tag}${target.id ? `#${target.id}` : ""} · ${Math.round(rect.width)}×${Math.round(rect.height)}px`;
    tooltipEl.textContent = label;
    tooltipEl.style.display = "block";
    tooltipEl.style.left = `${Math.max(8, Math.min(window.innerWidth - 220, rect.left))}px`;
    tooltipEl.style.top = `${rect.top > 30 ? rect.top - 28 : rect.bottom + 6}px`;
  }

  async function onClick(e) {
    if (!active || !picking) return;
    const target = e.target;
    if (!target || isOwnElement(target)) return;

    e.preventDefault();
    e.stopPropagation();

    const core = await loadCore();
    currentSpec = core.extractElementSpec(target, window);
    picking = false;
    tooltipEl.style.display = "none";
    renderPanel(core);
  }

  function onKeyDown(e) {
    if (!active) return;
    if (e.key === "Escape") {
      stopInspector();
    }
  }

  async function startInspector() {
    ensureUI();
    await refreshState();
    const core = await loadCore();
    active = true;
    picking = true;
    currentSpec = null;
    pinnedSpecA = null;
    compareMode = false;

    document.addEventListener("mousemove", onMouseMove, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKeyDown, true);
    renderPanel(core);
  }

  function stopInspector() {
    active = false;
    picking = false;
    document.removeEventListener("mousemove", onMouseMove, true);
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("keydown", onKeyDown, true);
    if (highlightEl) highlightEl.style.display = "none";
    if (tooltipEl) tooltipEl.style.display = "none";
    if (panelEl) panelEl.style.display = "none";
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === "SPECSNAP_TOGGLE") {
      if (active) {
        stopInspector();
        sendResponse({ active: false });
      } else {
        startInspector().then(() => sendResponse({ active: true }));
        return true;
      }
    }
  });
})();
