# SpecSnap — Chrome Extension & Reusable Micro-Product Base

Click any webpage element to inspect its computed CSS (Free) or copy a ticket-ready Markdown spec & A/B style diff for **GitHub, Linear, and Jira** (Pro, $15 one-time via Gumroad).

## 1. Load Locally in Chrome (2 Minutes)
1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this folder (`/Users/gulugulu/.gemini/antigravity/scratch/specsnap`).
4. Open any regular website (e.g., `github.com`), click the **SpecSnap** toolbar icon (or press `Alt+Shift+S`), and click an element.

## 2. Connect Your Gumroad Product (Zero Backend)
1. Create a `$15` product on Gumroad and enable **Generate a unique license key per sale**.
2. Open [`src/lib/license.js`](src/lib/license.js) and replace:
   - `productId: "YOUR_GUMROAD_PRODUCT_ID"`
   - `checkoutUrl: "https://gumroad.com/l/specsnap-pro"`
3. Package a release zip:
   ```bash
   bash scripts/package.sh
   ```
   Output: `dist/specsnap-v0.1.0.zip` — upload directly to the Chrome Web Store Developer Dashboard.

## 3. Enable Full Auto-Publish via GitHub Actions
Push this repository to GitHub. Every push to `main` runs unit tests (`npm test`) and builds the `.zip` artifact.
To auto-publish updates to the Chrome Web Store whenever you push a version tag (e.g., `git tag v0.1.1 && git push --tags`), add these 4 GitHub Repository Secrets:
- `CWS_EXTENSION_ID`
- `CWS_CLIENT_ID`
- `CWS_CLIENT_SECRET`
- `CWS_REFRESH_TOKEN`

## 4. Reuse as Your Micro-Extension Factory
To launch Extension #2 (e.g., Table Export & Validation) or #3 (Demo Blur Check):
- Keep `src/lib/license.js`, `src/popup/`, `.github/workflows/release.yml`, `scripts/package.sh`, and `docs/PRIVACY_POLICY.md` as your shared base.
- Swap only `src/lib/style-spec.js` and `src/content/inspector.js` with the new extension's core logic.
