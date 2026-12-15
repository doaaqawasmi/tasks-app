# Tasks app

Plain HTML, CSS and JavaScript. No build step.

## Run it

Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8743
```

then go to http://localhost:8743

## Files

- `index.html` – All tasks page (tabs, search, Assign To filter, cards, Create Task popup)
- `task.html` – Task details page, opened as `task.html?id=T-25`
- `css/styles.css` – all styles; colors are CSS variables at the top
- `js/store.js` – the task data, saving to `localStorage`, and shared helpers
- `js/list.js` – code for the All tasks page
- `js/detail.js` – code for the Task details page (status button, delete, subtasks, notes, pie chart, calendar)

Changes are saved in the browser's `localStorage`. To go back to the starting tasks,
run `Store.reset()` in the browser console and reload.
