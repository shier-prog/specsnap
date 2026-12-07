# SpecSnap — Chrome Web Store & Gumroad Listing Copy

## Chrome Web Store Title
`SpecSnap — CSS Spec to Ticket`

## Short Description (≤ 132 chars)
`Click any element to inspect CSS and copy a ticket-ready Markdown spec or A/B style diff for GitHub, Linear, and Jira.`

## Full Description (Copy-Paste Ready)
Stop taking messy DevTools screenshots just to report a font size or padding mismatch.

**SpecSnap** lets frontend engineers, designers, and QA testers click any element on a webpage and immediately copy a clean, structured visual style report ready to paste into **GitHub Issues, Linear, or Jira**.

### Free Features (No account required)
- **Instant Hover Inspector:** Press `Alt+Shift+S` (or click the toolbar icon) to highlight any element with live dimensions.
- **Clean Computed CSS Copy:** One click copies curated typography, spacing, border, and HEX color styles (no bloated 200-line DevTools dump).
- **100% Local & Private:** Only activates when you click it. Zero tracking, zero background scraping.

### Pro Features ($15 One-Time — No Subscription)
- **Ticket-Ready Markdown Specs:** Automatically includes page URL, viewport size, DPR, element bounding box, selector, and a formatted style table.
- **GitHub, Linear & Jira Templates:** Switch output formats with one click.
- **A/B Style Diff:** Pin Element A, click Element B, and copy a Markdown table showing *only* the visual differences between them.

## Chrome Web Store Permission Justifications (for Review Form)
- **`activeTab`**: Used only when the user explicitly clicks the extension icon or triggers the shortcut to inspect elements on the current tab.
- **`scripting`**: Injects the isolated Shadow DOM inspector overlay into the active tab on user action.
- **`storage`**: Stores the user's preferred ticket template (`github` / `linear` / `jira`) and optional Pro license activation status in `chrome.storage.sync`.
- **Host permission `https://api.gumroad.com/*`**: Used exclusively when a user enters a Gumroad Pro license key to verify its validity against Gumroad's public Licenses API.

## Gumroad Product Setup ($15 One-Time)
- **Product Name:** `SpecSnap Pro — Lifetime License`
- **Price:** `$15` (one-time)
- **Settings → License Keys:** Enable **"Generate a unique license key per sale"**
- **Receipt Email Note:**
  > Thanks for supporting SpecSnap!
  > 1. Click the SpecSnap icon in your Chrome toolbar.
  > 2. Paste your License Key above and click **Activate**.
  > Your Pro features (GitHub/Linear/Jira Markdown tickets + A/B Style Diff) unlock immediately and sync across your Chrome profile.
