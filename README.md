# Life

A private app that connects projects, plans and a log of time. It was called Planner, and the folder, data file and some file names still are. This is a new build. It took the first planner (`planner-app`) as a starting point and shares no files with it.

It is a static page: no build step, no libraries, no server. **All data shown on first run is made up.**

## Status

| Part | State |
|---|---|
| New look, all pages, light and dark, phone layout | Working |
| Saving | In the browser (`localStorage`), then to the copies below |
| Encrypted GitHub sync | Working. Settings > GitHub sync, once per device |
| Data file on the Mac | Working, when opened with `Start Planner.command` |
| Backup export and import | Working, in Settings |

## Where the data goes

```
iPhone  <-->  private GitHub repository  <-->  browser on the Mac  <-->  ~/PlannerPrivate/planner.json
              (encrypted)                                              (plain, for Claude)
```

- Each copy is merged by record, and the newest change to a record wins. Deleted records are kept as marks, so a deletion also travels.
- GitHub holds one file, `board/planner.json`: gzip, then AES-256-GCM, with a key made from the passphrase (PBKDF2-SHA-256, 600,000 rounds). It never touches the first planner's `data/` folder.
- The passphrase is not stored. A device keeps the token and a key that scripts cannot read out.
- A running timer stays on the device where it was started; the entry is shared when it stops.

## Pages

The menu follows time horizons. Each heading opens and closes, and stays as you left it on that device. More pages for Week and Month are planned.

| Menu | Page | Purpose |
|---|---|---|
| Day | Dashboard | Time by kind and by activity: yesterday, or another day, beside the average day |
| | Log time | Choose kind, area, sub-area, project (last used is preselected), then Start; starting another logs the first |
| | Plan day | List and calendar with start and end times. No logging here |
| | Day log | One day's entries as a list and a calendar |
| | Plan vs log | One day's plan and log side by side on one time scale |
| | My tasks | Every task, by when it is due. Also under Week |
| | Time history | Entries, and totals by activity, kind, area, sub-area, project or co-author |
| Week | Dashboard | Like the day's, for last week and the average week |
| | Plan week | Seven days; drag tasks onto a day |
| Month | Dashboard | Like the day's, for last month and the average month |
| Long-term | Dashboard | Projects by status, deadlines, quiet projects, recent hours |
| | Projects | Main board: grouped table, filtered by kind, area or sub-area |
| | (one project) | Tasks, submissions (research and books), time, notes, people and links |
| | (List view) | Same projects with the whole title on its own line and the details below |
| | Kanban | Projects by status, one board per kind or area |
| | Timeline | Projects from start to due date |
| | Areas | Add, edit and move areas and sub-areas; sort many projects at once |
| Lists | One page each | People, journals and publishers, universities and conferences, activity types |
| | Settings | Appearance, sync, backup |

Averages cover the 30 days, 12 weeks or 12 months before the period shown, and leave out those with nothing logged.

## Hierarchy

Kind > area > sub-area > project. Kinds are fixed in `KINDS` in `js/model.js` (Spiritual, Personal, Interpersonal, Researcher/Thinker, Public; Personal is stored as `physical`). A sub-area is a record in `areas` with a `parent_id`, and takes its kind from its area. Plans and time belong to a project, or directly to an area.

`projects.kind` is an older field with a different meaning: the project type (research, book, other). It decides whether submissions apply.

## Files

```
index.html            page frame and security policy
icon.svg              the icon; apple-touch-icon.png is the same for the iPhone Home Screen
css/tokens.css        every colour and size: change the look here
css/layout.css        menu, top bar, phone bar
css/components.css    buttons, board tables, status cells, Kanban, menus, dialogs
css/pages.css         styles used by one page only
js/app.js             start-up, menu, page switching, events, drag and drop
js/store.js           the only file that reads or writes saved data
js/model.js           statuses, priorities and their colours; questions asked of the data
js/calendar.js        one day drawn as a calendar
js/ui.js              shared pieces: coloured cells, menus, dialogs, task table
js/util.js            dates, text escaping
js/sync.js            GitHub sync, encryption, and the link to the file on the Mac
js/sample.js          made-up data for first run
js/pages/*.js         one file per page
tools/server.py       serves the page on the Mac and keeps the data file in step
tools/open.sh         opens the page, in a chosen Chrome profile if there is one
tools/planner_data.py reads, checks and changes the data file, with backups
```

**To add a page:** write `js/pages/<name>.js` with a function that returns `` html`...` ``, then add it to `PAGES` and `MENU` in `js/app.js`.
**Project statuses** keep the first planner's stored words but show general names: `Under review` shows as Submitted (awaiting any decision), `Resubmit` as To revise, `Published` as Completed.
**Times** are always 24h: use `timeIn` in `js/ui.js`, not the browser's own time field.
**To change a status or its colour:** edit `FIELDS` in `js/model.js`.

## Records

Eleven tables: `areas`, `activity_types`, `projects`, `people`, `project_people`, `outlets`, `hosts` (universities and conferences), `submissions`, `tasks`, `plan_items`, `time`. Each record is `{id, ..., u: last change in ms, x: 1 if deleted}`, as in the first planner. New optional fields: `projects.start`, `projects.due`, `tasks.priority`, `tasks.estimate`, `areas.color`, `areas.kind`, `areas.parent_id`, `plan_items.start`, `plan_items.end`, `plan_items.area_id`, `time.area_id`, `projects.also_ids` (secondary areas; lists show them; time reports count hours only in the main area).

## Open it on this computer

Double-click `Start Planner.command` and leave its window open, or run `python3 tools/server.py`. Then open http://localhost:8792

## Set up sync

1. Publish this folder as a **public** repository, then on github.com: Settings > Pages > Deploy from a branch > `main`, `/ (root)`.
2. Create a fine-grained token limited to the **private** data repository, with Contents: Read and write and nothing else.
3. On the Mac: Settings > GitHub sync. Enter the user name, repository, token and a new passphrase (twice). Keep both in a password manager.
4. On the phone: open the Pages address, add it to the Home Screen, open it from there, and enter the same details once.
