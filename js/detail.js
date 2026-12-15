/* Task details page: task card, status button, delete, subtasks, notes,
   the tasks pie chart and the calendar. Opened as task.html?id=T-25 */

const params = new URLSearchParams(location.search);
const taskId = params.get("id") || (Store.all()[0] && Store.all()[0].id);

const $ = (id) => document.getElementById(id);
const taskEl = $("task");
const noticeEl = $("notice");

let lastDeleted = null; // { task, index } so Undo can put it back

/* ---------- Task card ---------- */
function renderTask() {
  const task = taskId ? Store.get(taskId) : null;

  if (!task) {
    taskEl.hidden = true;
    noticeEl.hidden = false;
    if (lastDeleted) {
      $("notice-title").textContent = "Task deleted";
      $("notice-text").textContent = `‘${lastDeleted.task.title}’ was removed.`;
      $("undo").hidden = false;
    } else {
      $("notice-title").textContent = "Task not found";
      $("notice-text").textContent = "It may have been deleted.";
      $("undo").hidden = true;
    }
    return;
  }

  noticeEl.hidden = true;
  taskEl.hidden = false;
  document.title = `${task.id} · ${task.title}`;

  $("task-title").textContent = task.title;
  const status = $("task-status");
  status.className = "pill pill--" + task.status;
  status.textContent = STATUSES[task.status].label;

  $("task-desc").textContent = task.description || "No description yet.";
  $("task-created").textContent = formatDate(task.created);
  $("task-assignees").replaceChildren(
    ...(task.assignees.length ? task.assignees : ["Nobody yet"]).map((name) => el("li", { text: name }))
  );
  $("next-step").textContent = NEXT_STEP[task.status].label;

  renderSubtasks(task);
  renderNotes(task);
}

$("next-step").addEventListener("click", () => {
  Store.update(taskId, (t) => ({ status: NEXT_STEP[t.status].to }));
  renderTask();
  renderChart();
});

/* ---------- Subtasks ---------- */
function renderSubtasks(task) {
  $("subtasks").replaceChildren(
    ...task.subtasks.map((sub, i) =>
      el("label", { class: "subtask" }, [
        el("input", {
          type: "checkbox",
          checked: sub.done,
          onchange: (e) => {
            Store.update(taskId, (t) => ({
              subtasks: t.subtasks.map((s, j) => (j === i ? { ...s, done: e.target.checked } : s)),
            }));
          },
        }),
        el("span", { class: "subtask__name", text: sub.name }),
        el("span", { class: "subtask__who", text: sub.who }),
        el("button", {
          type: "button",
          class: "subtask__remove",
          "aria-label": "Remove subtask " + sub.name,
          onclick: (e) => {
            e.preventDefault();
            Store.update(taskId, (t) => ({ subtasks: t.subtasks.filter((_, j) => j !== i) }));
            renderTask();
          },
        }, "×"),
      ])
    )
  );
}

const subtaskDialog = setupDialog($("subtask-dialog"));
const subtaskForm = $("subtask-form");
const subtaskSubmit = subtaskForm.querySelector('[type="submit"]');

$("add-subtask").addEventListener("click", () => {
  subtaskForm.reset();
  subtaskSubmit.disabled = true;
  subtaskDialog.showModal();
  subtaskForm.elements.name.focus();
});

subtaskForm.addEventListener("input", () => {
  subtaskSubmit.disabled = !subtaskForm.elements.name.value.trim();
});

subtaskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = subtaskForm.elements.name.value.trim();
  const who = subtaskForm.elements.who.value.trim() || "Unassigned";
  if (!name) return;
  Store.update(taskId, (t) => ({ subtasks: [...t.subtasks, { name, who, done: false }] }));
  subtaskDialog.close();
  renderTask();
});

/* ---------- Notes ---------- */
const noteForm = $("note-form");
const notesToggle = $("toggle-notes");

function renderNotes(task) {
  $("notes").replaceChildren(...task.notes.map((text) => el("p", { class: "note", text })));
}

notesToggle.addEventListener("click", () => {
  const open = noteForm.hidden;
  noteForm.hidden = !open;
  notesToggle.setAttribute("aria-expanded", String(open));
  if (open) $("note-text").focus();
});

noteForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("note-text").value.trim();
  if (!text) return;
  Store.update(taskId, (t) => ({ notes: [...t.notes, text] }));
  $("note-text").value = "";
  noteForm.hidden = true;
  notesToggle.setAttribute("aria-expanded", "false");
  renderTask();
});

/* ---------- Delete ---------- */
const deleteDialog = setupDialog($("delete-dialog"));

$("delete-task").addEventListener("click", () => {
  const task = Store.get(taskId);
  $("delete-name").textContent = `‘${task.title}’`;
  $("delete-status").textContent = STATUSES[task.status].label.toLowerCase();
  deleteDialog.showModal();
});

$("confirm-delete").addEventListener("click", () => {
  lastDeleted = Store.remove(taskId);
  deleteDialog.close();
  renderTask();
  renderChart();
});

$("undo").addEventListener("click", () => {
  if (!lastDeleted) return;
  Store.restore(lastDeleted.task, lastDeleted.index);
  lastDeleted = null;
  renderTask();
  renderChart();
});

/* ---------- Pie chart ---------- */
const CHART_ORDER = ["done", "progress", "todo", "qa"];

function renderChart() {
  const tasks = Store.all();
  const total = tasks.length;
  const counts = CHART_ORDER.map((key) => tasks.filter((t) => t.status === key).length);

  const pie = $("pie");
  const stops = [];
  const labels = [];
  let start = 0;
  counts.forEach((count, i) => {
    if (!count) return;
    const end = start + count / total;
    const color = STATUSES[CHART_ORDER[i]].color;
    stops.push(`${color} ${(start * 100).toFixed(2)}% ${(end * 100).toFixed(2)}%`);

    // put the % label in the middle of its slice
    const angle = ((start + end) / 2) * 2 * Math.PI;
    const x = 50 + 31 * Math.sin(angle);
    const y = 50 - 31 * Math.cos(angle);
    const dark = CHART_ORDER[i] === "todo" || CHART_ORDER[i] === "qa";
    labels.push(
      el("span", {
        class: "pie__label",
        style: `left:${x}%;top:${y}%;color:${dark ? "#1F2033" : "#FFFFFF"}`,
        text: Math.round((count / total) * 100) + "%",
      })
    );
    start = end;
  });

  pie.style.background = total ? `conic-gradient(${stops.join(", ")})` : "";
  pie.replaceChildren(...labels);
  pie.setAttribute(
    "aria-label",
    "Tasks by status: " + CHART_ORDER.map((k, i) => `${STATUSES[k].chart} ${counts[i]}`).join(", ")
  );

  $("legend").replaceChildren(
    ...CHART_ORDER.map((key, i) =>
      el("li", {}, [
        el("span", { class: "legend__swatch", style: "background:" + STATUSES[key].color }),
        STATUSES[key].chart,
        el("span", { class: "legend__count", text: String(counts[i]) }),
      ])
    )
  );
}

/* ---------- Calendar ---------- */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const today = new Date();
let shown = new Date(today.getFullYear(), today.getMonth(), 1);

function renderCalendar() {
  const y = shown.getFullYear();
  const m = shown.getMonth();
  $("month-prev").textContent = MONTHS[(m + 11) % 12].slice(0, 3);
  $("month-current").textContent = `${MONTHS[m]} ${y}`;
  $("month-next").textContent = MONTHS[(m + 1) % 12].slice(0, 3);

  const cells = DAYS.map((d) => el("span", { class: "calendar__dow", text: d }));
  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  for (let i = 0; i < firstDay; i++) cells.push(el("span"));
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = y === today.getFullYear() && m === today.getMonth() && d === today.getDate();
    cells.push(
      el("span", {
        class: "calendar__day" + (isToday ? " calendar__day--today" : ""),
        "aria-current": isToday ? "date" : null,
        text: String(d),
      })
    );
  }
  $("calendar-grid").replaceChildren(...cells);
}

$("prev-month").addEventListener("click", () => {
  shown = new Date(shown.getFullYear(), shown.getMonth() - 1, 1);
  renderCalendar();
});
$("next-month").addEventListener("click", () => {
  shown = new Date(shown.getFullYear(), shown.getMonth() + 1, 1);
  renderCalendar();
});

/* ---------- Header filter: picking a person jumps to the filtered list ---------- */
const assigneeEl = $("assignee");
for (const name of allPeople(Store.all())) assigneeEl.append(el("option", { value: name, text: name }));
assigneeEl.addEventListener("change", () => assigneeEl.form.submit());

renderTask();
renderChart();
renderCalendar();
