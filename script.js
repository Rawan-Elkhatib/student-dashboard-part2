/* ==========================================================
   Student Dashboard, Part 2 – script.js
   Branch: feature/theme-and-name  (Feature 1)
   Sections are in the same order as the three feature branches:
   1) Theme + name   2) Tasks   3) URL filter + live info
   ========================================================== */

/* ---------- Shared: keys, element helper, safe storage ---------- */
const THEME_KEY = "student-dashboard:theme";
const NAME_KEY = "student-dashboard:name";
const TASKS_KEY = "student-dashboard:tasks";
const FILTERS = ["all", "pending", "done"];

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

/* ==========================================================
   Feature 2 – Task list
   ========================================================== */
const taskForm = byId("task-form");
const taskInput = byId("task-input");
const taskList = byId("task-list");
const emptyMsg = byId("empty-msg");
const filterButtons = document.querySelectorAll("[data-filter]");

// Reads a saved value; gives the fallback if nothing is saved or the text is broken
function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

// Saves a value as JSON text; warns instead of crashing
function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    console.warn("Could not save", key);
  }
}

// A saved item is only accepted if it has the three expected parts
function isTask(item) {
  return (
    typeof item === "object" &&
    item !== null &&
    typeof item.id === "number" &&
    typeof item.text === "string" &&
    typeof item.done === "boolean"
  );
}

function loadTasks() {
  const saved = loadJSON(TASKS_KEY, []);
  // Valid JSON that is not a list (for example {} or 5) must not crash the page
  return Array.isArray(saved) ? saved.filter(isTask) : [];
}

let tasks = loadTasks();

// Every change builds a NEW list, saves it, and redraws
function updateTasks(nextTasks) {
  tasks = nextTasks;
  saveJSON(TASKS_KEY, tasks);
  renderTasks();
}

function addTask(text) {
  updateTasks([...tasks, { id: Date.now(), text, done: false }]);
}

function toggleTask(id) {
  updateTasks(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
}

function deleteTask(id) {
  updateTasks(tasks.filter((task) => task.id !== id));
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault(); // pressing Enter in the field also lands here
  const text = taskInput.value.trim();
  if (text === "") return;
  addTask(text);
  taskInput.value = "";
});

// Builds one list item. Everything typed by the user goes in with textContent.
function createTaskItem(task) {
  const item = document.createElement("li");
  item.className = task.done ? "task-item done" : "task-item";

  const label = document.createElement("label");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "chk";
  checkbox.checked = task.done;
  checkbox.addEventListener("change", () => toggleTask(task.id));

  const text = document.createElement("span");
  text.className = "task-text";
  text.textContent = task.text;

  label.append(checkbox, text);

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn small";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => deleteTask(task.id));

  item.append(label, deleteBtn);
  return item;
}

/* ==========================================================
   Feature 3 – Filter in the URL
   ========================================================== */
function readFilterFromURL() {
  const value = new URLSearchParams(location.search).get("filter");
  return FILTERS.includes(value) ? value : "all"; // missing or invalid -> all
}

let filter = readFilterFromURL();

function setFilter(next) {
  filter = next;
  const params = new URLSearchParams(location.search); // keeps other parameters
  params.set("filter", next);
  // replaceState: no reload and no extra Back-button step
  history.replaceState(null, "", `${location.pathname}?${params}${location.hash}`);
  renderTasks();
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});

function matchesFilter(task) {
  if (filter === "pending") return !task.done;
  if (filter === "done") return task.done;
  return true;
}

function renderTasks() {
  const visible = tasks.filter(matchesFilter);

  taskList.replaceChildren(...visible.map(createTaskItem));

  if (tasks.length === 0) {
    emptyMsg.textContent = "No tasks yet.";
  } else if (visible.length === 0) {
    emptyMsg.textContent = "No tasks in this view.";
  } else {
    emptyMsg.textContent = "";
  }
  emptyMsg.hidden = visible.length > 0;

  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

renderTasks();

/* ==========================================================
   Feature 4 – Live info (clock + offline banner)
   ========================================================== */
const clock = byId("clock");
const offlineBanner = byId("offline-banner");

function tick() {
  clock.textContent = new Date().toLocaleTimeString();
}

// The id of the only timer. If the clock is ever started again, the old one is stopped first.
let clockId = null;

function startClock() {
  if (clockId !== null) clearInterval(clockId);
  tick(); // already filled in when the page opens
  clockId = setInterval(tick, 1000);
}

startClock();

function showStatus() {
  offlineBanner.hidden = navigator.onLine;
}

window.addEventListener("online", showStatus);
window.addEventListener("offline", showStatus);
showStatus(); // correct state on first load
