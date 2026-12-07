const planBadge = document.getElementById("plan-badge");
const toggleBtn = document.getElementById("toggle-btn");
const toggleError = document.getElementById("toggle-error");
const tplButtons = document.querySelectorAll(".tpl-btn");
const freeView = document.getElementById("free-view");
const proView = document.getElementById("pro-view");
const priceLabel = document.getElementById("price-label");
const buyLink = document.getElementById("buy-link");
const licenseInput = document.getElementById("license-input");
const activateBtn = document.getElementById("activate-btn");
const licenseMsg = document.getElementById("license-msg");
const licenseMeta = document.getElementById("license-meta");
const deactivateBtn = document.getElementById("deactivate-btn");

function renderState(state) {
  planBadge.textContent = state.isPro ? "PRO" : "FREE";
  planBadge.classList.toggle("pro", state.isPro);

  tplButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tpl === state.template);
  });

  priceLabel.textContent = state.priceLabel || "$15 one-time";
  buyLink.href = state.checkoutUrl || "https://www.creem.io/product/prod_3MrCQU7ZgjCAOlXFvCflSC";

  if (state.isPro && state.license) {
    freeView.classList.add("hidden");
    proView.classList.remove("hidden");
    const masked = state.license.key
      ? `${state.license.key.slice(0, 6)}••••${state.license.key.slice(-4)}`
      : "Verified";
    licenseMeta.textContent = state.license.email
      ? `${state.license.email} (${masked})`
      : `Key: ${masked}`;
  } else {
    freeView.classList.remove("hidden");
    proView.classList.add("hidden");
  }
}

async function loadState() {
  const res = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  if (res && res.ok) {
    renderState(res.state);
  }
}

toggleBtn.addEventListener("click", async () => {
  toggleError.textContent = "";
  const res = await chrome.runtime.sendMessage({ type: "TOGGLE_ACTIVE_TAB" });
  if (res && res.ok) {
    window.close();
  } else {
    toggleError.textContent = (res && res.error) || "Unable to open inspector on this tab.";
  }
});

tplButtons.forEach((btn) => {
  btn.addEventListener("click", async () => {
    const template = btn.dataset.tpl;
    await chrome.runtime.sendMessage({ type: "SET_TEMPLATE", template });
    await loadState();
  });
});

activateBtn.addEventListener("click", async () => {
  const key = licenseInput.value.trim();
  licenseMsg.className = "msg";
  licenseMsg.textContent = "Verifying license key...";
  activateBtn.disabled = true;

  const res = await chrome.runtime.sendMessage({
    type: "ACTIVATE_LICENSE",
    licenseKey: key
  });

  activateBtn.disabled = false;
  if (res && res.ok) {
    licenseInput.value = "";
    licenseMsg.className = "msg success";
    licenseMsg.textContent = "Pro unlocked!";
    await loadState();
  } else {
    licenseMsg.className = "msg error";
    licenseMsg.textContent = (res && res.error) || "Activation failed.";
  }
});

deactivateBtn.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "DEACTIVATE_LICENSE" });
  await loadState();
});

loadState();
