/* Shared data, storage and helpers for both pages.
   Tasks are kept in localStorage so changes (new tasks, status, subtasks,
   notes, deletes) survive a page reload and show up on both pages. */

const STORAGE_KEY = "enum-tasks-v2";

const STATUSES = {
  todo:     { label: "Pending",     tab: "To Do",       chart: "To Do",       color: "var(--chart-todo)" },
  progress: { label: "In Progress", tab: "In Progress", chart: "In Progress", color: "var(--chart-progress)" },
  done:     { label: "Completed",   tab: "Completed",   chart: "Completed",   color: "var(--chart-done)" },
  qa:       { label: "QA",          tab: "QA",          chart: "QA",          color: "var(--chart-qa)" },
};

/* What the main button on the details page does in each status. */
const NEXT_STEP = {
  todo:     { to: "progress", label: "Work on it Now" },
  progress: { to: "qa",       label: "Send to QA" },
  qa:       { to: "done",     label: "Mark as Completed" },
  done:     { to: "todo",     label: "Reopen Task" },
};

const SEED_TASKS = [
  { id: "T-21", title: "Create a Design System for Enum Workspace.", status: "todo", assignees: ["Rami Saleh", "Nora Lindqvist", "Daniel Ortiz"] },
  { id: "T-22", title: "Write onboarding copy for new users.", status: "progress", assignees: ["Daniel Ortiz", "Rami Saleh"] },
  { id: "T-23", title: "Audit color contrast on the dashboard.", status: "done", assignees: ["Nora Lindqvist", "Daniel Ortiz", "Rami Saleh"] },
  { id: "T-24", title: "Build the settings page layout.", status: "done", assignees: ["Rami Saleh", "Nora Lindqvist"] },
  {
    id: "T-25", title: "Work on a personal landing page project.", status: "todo",
    description: "I aim to create a simple design system to teach aspiring designers in my forthcoming class on the 2nd of October 2021.",
    created: "2021-01-21",
    assignees: ["Rami Saleh", "Nora Lindqvist", "Daniel Ortiz"],
    subtasks: [
      { name: "Pick a type scale and colors", who: "Rami Saleh", done: true },
      { name: "Build the button and input components", who: "Nora Lindqvist", done: false },
    ],
  },
  { id: "T-26", title: "Prepare the sprint review slides.", status: "progress", assignees: ["Nora Lindqvist", "Rami Saleh", "Daniel Ortiz"] },
  { id: "T-27", title: "Fix the date picker on mobile.", status: "qa", assignees: ["Daniel Ortiz", "Nora Lindqvist"] },
  { id: "T-28", title: "Set up the shared icon library.", status: "progress", assignees: ["Rami Saleh", "Daniel Ortiz", "Nora Lindqvist"] },
  { id: "T-29", title: "Map the notification flow.", status: "todo", assignees: ["Nora Lindqvist", "Daniel Ortiz"] },
  { id: "T-30", title: "Interview five users about filters.", status: "done", assignees: ["Daniel Ortiz", "Rami Saleh", "Nora Lindqvist"] },
  { id: "T-31", title: "Write release notes for v2.4.", status: "qa", assignees: ["Rami Saleh", "Nora Lindqvist", "Daniel Ortiz"] },
  { id: "T-32", title: "Update the brand typography scale.", status: "done", assignees: ["Rami Saleh"] },
];

/* Fill in fields a task may be missing, so every page can rely on them. */
function normalize(task) {
  return {
    description: "",
    created: "2021-01-21",
    assignees: [],
    subtasks: [],
    notes: [],
    ...task,
  };
}

const Store = {
  all() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(saved)) return saved.map(normalize);
    } catch (e) { /* bad data: fall back to the seed */ }
    return SEED_TASKS.map(normalize);
  },
  save(tasks) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  },
  get(id) {
    return this.all().find((t) => t.id === id) || null;
  },
  update(id, change) {
    const tasks = this.all().map((t) => (t.id === id ? { ...t, ...change(t) } : t));
    this.save(tasks);
    return tasks.find((t) => t.id === id) || null;
  },
  add(task) {
    const tasks = this.all();
    const maxNum = tasks.reduce((m, t) => Math.max(m, parseInt(t.id.slice(2), 10) || 0), 0);
    const created = normalize({ ...task, id: "T-" + (maxNum + 1), created: new Date().toISOString().slice(0, 10) });
    this.save([...tasks, created]);
    return created;
  },
  remove(id) {
    const tasks = this.all();
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) return null;
    const [removed] = tasks.splice(index, 1);
    this.save(tasks);
    return { task: removed, index };
  },
  restore(task, index) {
    const tasks = this.all();
    tasks.splice(index, 0, task);
    this.save(tasks);
  },
  reset() {
    localStorage.removeItem(STORAGE_KEY);
  },
};

/* ---------- Helpers ---------- */

function initials(name) {
  return name.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
}

/* Same person always gets the same avatar tone. */
function avatarTone(name) {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return sum % 3;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of [].concat(children)) {
    if (child == null) continue;
    node.append(child instanceof Node ? child : document.createTextNode(child));
  }
  return node;
}

function avatar(name) {
  return el("span", { class: "avatar avatar--" + avatarTone(name), title: name, text: initials(name) });
}

function pill(status) {
  return el("span", { class: "pill pill--" + status, text: STATUSES[status].label });
}

function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d} / ${m} / ${y}`;
}

/* Wire up a <dialog>: close button, click on the backdrop, and Escape (built in). */
function setupDialog(dialog) {
  dialog.querySelectorAll("[data-close]").forEach((btn) =>
    btn.addEventListener("click", () => dialog.close())
  );
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (outside) dialog.close();
  });
  return dialog;
}

/* Every assignee name used across tasks, for the "Assign To" filter. */
function allPeople(tasks) {
  return [...new Set(tasks.flatMap((t) => t.assignees))].sort();
}
