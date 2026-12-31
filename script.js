/* ==========================================================
   Student Dashboard, Part 2 – script.js
   Branch: feature/theme-and-name  (Feature 1)
   ========================================================== */

/* ---------- Shared: keys, element helper, safe storage ---------- */
const THEME_KEY = "student-dashboard:theme";
const NAME_KEY = "student-dashboard:name";

const byId = (id) => document.getElementById(id);

// Plain-text storage helpers (storage can throw, e.g. in some private modes)
function readText(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writeText(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    console.warn("Could not save", key);
  }
}
function removeText(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    console.warn("Could not remove", key);
  }
}

/* ==========================================================
   Feature 1 – Theme and name
   The page's light/dark look is driven by the hidden checkbox #theme
   (checked = light). The script keeps that checkbox in sync.
   ========================================================== */
const themeCheckbox = byId("theme");
const themeBtn = byId("theme-btn");
const greeting = byId("greeting");
const nameForm = byId("name-form");
const nameInput = byId("name-input");
const forgetBtn = byId("forget-btn");

function getInitialTheme() {
  const saved = readText(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  // First visit: follow the device
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

let theme = getInitialTheme();

function applyTheme() {
  themeCheckbox.checked = theme === "light";
  themeBtn.textContent = theme === "dark" ? "Switch to light" : "Switch to dark";
}

function setTheme(next) {
  theme = next;
  writeText(THEME_KEY, theme); // saved straight away
  applyTheme();
}

themeBtn.addEventListener("click", () => {
  setTheme(theme === "dark" ? "light" : "dark");
});
// The sidebar "Light Mode" switch toggles the same checkbox, so listen to it too
themeCheckbox.addEventListener("change", () => {
  setTheme(themeCheckbox.checked ? "light" : "dark");
});

function getSavedName() {
  return (readText(NAME_KEY) ?? "").trim();
}

function renderGreeting() {
  const name = getSavedName();
  greeting.textContent = name ? `Welcome back, ${name}!` : "Welcome, student!";
}

nameForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (name === "") return; // empty or spaces only: nothing changes
  writeText(NAME_KEY, name);
  renderGreeting();
  nameInput.value = "";
});

forgetBtn.addEventListener("click", () => {
  if (getSavedName() === "") return; // nothing saved: do nothing
  if (confirm("Forget your saved name?")) {
    removeText(NAME_KEY);
    renderGreeting();
  }
});

applyTheme();
renderGreeting();
