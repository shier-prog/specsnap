import { GUMROAD_CONFIG, STORAGE_KEYS, verifyGumroadLicense } from "./lib/license.js";

async function getStoredState() {
  const data = await chrome.storage.sync.get([STORAGE_KEYS.license, STORAGE_KEYS.template]);
  const license = data[STORAGE_KEYS.license] || null;
  const template = data[STORAGE_KEYS.template] || "github";
  return {
    isPro: Boolean(license && license.isPro),
    license,
    template,
    checkoutUrl: GUMROAD_CONFIG.checkoutUrl,
    priceLabel: GUMROAD_CONFIG.priceLabel
  };
}

async function injectAndToggleInspector(tabId) {
  if (!tabId) return { ok: false, error: "No active tab." };
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["src/content/inspector.js"]
    });
    const response = await chrome.tabs.sendMessage(tabId, { type: "SPECSNAP_TOGGLE" });
    return { ok: true, active: Boolean(response && response.active) };
  } catch (err) {
    return {
      ok: false,
      error:
        "Cannot inspect this page (Chrome blocks extensions on chrome:// or Web Store pages). Try a regular website."
    };
  }
}

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "toggle-inspector") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.id) {
    await injectAndToggleInspector(tab.id);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    switch (message?.type) {
      case "GET_STATE": {
        const state = await getStoredState();
        sendResponse({ ok: true, state });
        break;
      }
      case "SET_TEMPLATE": {
        const allowed = ["github", "linear", "jira"];
        const template = allowed.includes(message.template) ? message.template : "github";
        await chrome.storage.sync.set({ [STORAGE_KEYS.template]: template });
        sendResponse({ ok: true, template });
        break;
      }
      case "ACTIVATE_LICENSE": {
        const result = await verifyGumroadLicense(message.licenseKey);
        if (result.ok) {
          await chrome.storage.sync.set({ [STORAGE_KEYS.license]: result.license });
        }
        sendResponse(result);
        break;
      }
      case "DEACTIVATE_LICENSE": {
        await chrome.storage.sync.remove(STORAGE_KEYS.license);
        sendResponse({ ok: true });
        break;
      }
      case "TOGGLE_ACTIVE_TAB": {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const res = await injectAndToggleInspector(tab?.id);
        sendResponse(res);
        break;
      }
      default:
        sendResponse({ ok: false, error: "Unknown message type" });
    }
  })();
  return true; // keep async message channel open
});
