/* All tasks page: tabs, search, "Assign To" filter, cards and Create Task. */

const TAB_ORDER = ["all", "todo", "progress", "done", "qa"];

const view = { tab: "all", query: "", person: "" };

const tabsEl = document.getElementById("tabs");
const gridEl = document.getElementById("grid");
const emptyEl = document.getElementById("empty");
const searchEl = document.getElementById("search");
const assigneeEl = document.getElementById("assignee");

const ARROW_ICON =
  '<svg width="26" height="14" viewBox="0 0 26 14" fill="currentColor" aria-hidden="true">' +
  '<rect x="0" y="6" width="6" height="2.4" rx="1.2"/>' +
  '<path d="M11 2.2c0-1.5 1.6-2.4 2.9-1.6l9.6 5.1c1.4.7 1.4 2.7 0 3.4l-9.6 5.1c-1.3.8-2.9-.1-2.9-1.6z"/></svg>';

function matchesFilters(task) {
  const q = view.query.trim().toLowerCase();
  const matchesQuery = !q || task.title.toLowerCase().includes(q) || task.id.toLowerCase().includes(q);
  const matchesPerson = !view.person || task.assignees.includes(view.person);
  return matchesQuery && matchesPerson;
}

function renderAssigneeOptions(tasks) {
  const current = assigneeEl.value;
  assigneeEl.replaceChildren(el("option", { value: "", text: "Assign To" }));
  for (const name of allPeople(tasks)) {
    assigneeEl.append(el("option", { value: name, text: name }));
  }
  assigneeEl.value = allPeople(tasks).includes(current) ? current : "";
  view.person = assigneeEl.value;
}

function renderTabs(filtered) {
  tabsEl.replaceChildren(
    ...TAB_ORDER.map((key) => {
      const count = key === "all" ? filtered.length : filtered.filter((t) => t.status === key).length;
      const selected = view.tab === key;
      return el(
        "button",
        {
          type: "button",
          role: "tab",
          id: "tab-" + key,
          class: "tab",
          "aria-selected": String(selected),
          tabindex: selected ? "0" : "-1",
          "data-key": key,
          onclick: () => selectTab(key),
        },
        [key === "all" ? "All Tasks" : STATUSES[key].tab, el("span", { class: "tab__count", text: String(count) })]
      );
    })
  );
}

function renderCard(task) {
  const link = el("a", {
    class: "card__link",
    href: "task.html?id=" + encodeURIComponent(task.id),
    "aria-label": `View task ${task.id}: ${task.title}`,
  }, "View Task");
  link.insertAdjacentHTML("beforeend", ARROW_ICON); // static icon markup, no user data

  return el("article", { class: "card" }, [
    el("div", { class: "card__top" }, [el("span", { class: "card__id", text: task.id }), pill(task.status)]),
    el("h2", { class: "card__title", text: task.title }),
    el("div", { class: "avatars" }, task.assignees.slice(0, 4).map(avatar)),
    link,
  ]);
}

function render() {
  const tasks = Store.all();
  const filtered = tasks.filter(matchesFilters);
  const visible = filtered.filter((t) => view.tab === "all" || t.status === view.tab);

  renderTabs(filtered);
  gridEl.setAttribute("aria-labelledby", "tab-" + view.tab);
  gridEl.replaceChildren(...visible.map(renderCard));
  emptyEl.hidden = visible.length > 0;
}

function selectTab(key, focus = false) {
  view.tab = key;
  render();
  if (focus) document.getElementById("tab-" + key).focus();
}

/* Arrow keys move between tabs. */
tabsEl.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const step = e.key === "ArrowRight" ? 1 : -1;
  const next = TAB_ORDER[(TAB_ORDER.indexOf(view.tab) + step + TAB_ORDER.length) % TAB_ORDER.length];
  selectTab(next, true);
});

searchEl.addEventListener("input", () => {
  view.query = searchEl.value;
  render();
});

assigneeEl.addEventListener("change", () => {
  view.person = assigneeEl.value;
  render();
});

/* ---------- Create Task popup ---------- */
const createDialog = setupDialog(document.getElementById("create-dialog"));
const createForm = document.getElementById("create-form");
const createSubmit = createForm.querySelector('[type="submit"]');

document.getElementById("create-task").addEventListener("click", () => {
  createForm.reset();
  createSubmit.disabled = true;
  createDialog.showModal();
  createForm.elements.title.focus();
});

createForm.addEventListener("input", () => {
  createSubmit.disabled = !createForm.elements.title.value.trim();
});

createForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = createForm.elements.title.value.trim();
  const who = createForm.elements.assignee.value.trim();
  if (!title) return;
  Store.add({ title, status: "todo", assignees: who ? [who] : [] });
  createDialog.close();
  renderAssigneeOptions(Store.all());
  view.tab = "all";
  render();
});

/* Refresh if the tasks change in another tab (e.g. a task was deleted). */
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY) {
    renderAssigneeOptions(Store.all());
    render();
  }
});

/* Filters can come from the details page header: index.html?q=...&person=...&create=1 */
const params = new URLSearchParams(location.search);
view.query = searchEl.value = params.get("q") || "";
renderAssigneeOptions(Store.all());
if (params.get("person")) {
  assigneeEl.value = params.get("person");
  view.person = assigneeEl.value;
}
render();
if (params.get("create")) document.getElementById("create-task").click();

/* Coming back with the browser's Back button: show the latest data. */
window.addEventListener("pageshow", (e) => {
  if (e.persisted) render();
});
