# SpecSnap — Launch Posts & 20-Second Demo Script

> **Tip:** Wait until Creem KYC + Cloudflare Worker `CREEM_API_KEY` are live before posting, so anyone who clicks "Get Pro ($15)" can activate immediately.

---

## 1. 20-Second Demo GIF / Video Script (Highest-Converting Asset)

1. **0–4s:** Open `demo/test-page.html` (or any real SaaS pricing page), press `Alt+Shift+S`, hover over a button to show the clean indigo box + live `176×42px` tooltip.
2. **4–10s:** Click the button → show the dark floating SpecSnap panel with curated typography, padding, and `#4F46E5` color swatch → click **Compare A/B** and click the second button.
3. **10–15s:** Click **Copy A/B Diff** (or **Copy Ticket MD**).
4. **15–20s:** Switch to a GitHub Issue or Linear ticket, press `Cmd+V`, click Preview → show the clean Markdown style diff table rendered instantly.

---

## 2. Reddit Post (`r/webdev` or `r/css` or `r/Frontend`)

**Title:**
`I built a tiny Chrome extension so I can stop taking DevTools screenshots for CSS bug tickets`

**Body:**
> Every week during QA or design review, I'd end up taking a cropped DevTools screenshot and manually typing out font-size, padding, HEX color, and viewport width into a GitHub Issue or Linear ticket.
>
> So I built **SpecSnap** — a lightweight Chrome extension that stays completely inactive until you click it (`Alt+Shift+S`):
> - **Free:** Hover any element, click to inspect curated styles (font, spacing, border, HEX colors), and copy a clean CSS snippet. No account, zero tracking.
> - **Pro ($15 one-time, no subscription):** One-click ticket-ready Markdown tables formatted for **GitHub Issues, Linear, or Jira** (including page URL, viewport size, DPR, and bounding box), plus an **A/B Style Diff** mode where you click two elements and copy only what differs between them.
>
> Chrome Web Store: https://chromewebstore.google.com/detail/mofnegfififajcjdjmjoladjninpmiea
> Website: https://specsnap.xuguangai.top/
>
> Would love honest feedback from frontend devs and QA folks — especially on which CSS properties you actually want (or don't want) in a visual bug report.

---

## 3. Hacker News (`Show HN`)

**Title:**
`Show HN: SpecSnap – Click any webpage element to copy a ticket-ready CSS Markdown spec`

**Text:**
> Hi HN,
>
> I built SpecSnap, a lightweight Manifest V3 Chrome extension for frontend engineers, designers, and QA teams who frequently file visual bug tickets.
>
> Instead of pasting cropped DevTools screenshots into GitHub Issues, Linear, or Jira, you press `Alt+Shift+S`, click an element, and copy either:
> - A clean, curated CSS snippet (free, 100% local, zero tracking)
> - A structured Markdown spec table with URL, viewport dimensions, DPR, bounding box, and computed styles, or an A/B diff table comparing two elements ($15 one-time upgrade, no subscription).
>
> Chrome Web Store: https://chromewebstore.google.com/detail/mofnegfififajcjdjmjoladjninpmiea
> Landing page & privacy policy: https://specsnap.xuguangai.top/
>
> Happy to hear feedback on the workflow or edge cases (like Shadow DOM / Tailwind / responsive breakpoints).
