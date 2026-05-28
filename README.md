# ModDesk

**Reddit-native mod operations board** — track open threads, leave handoff notes, and spot report spikes. Built for the [Reddit Mod Tools Hackathon](https://developers.reddit.com) on Devvit.

ModDesk is **not** a sticky post. It is a **state-backed custom post** updated through mod menu actions (add watch, resolve, snooze, handoff, export).

---

## What is ModDesk?

When mods hand off between timezones or teammates, context lives in Discord, modmail, and memory. ModDesk keeps **open watches** and a **one-line handoff** on a pinned board inside your sub — tied to posts, with optional report-velocity warnings.

---

## Quick start

### Prerequisites

- Node.js 22+
- [Devvit CLI](https://developers.reddit.com/docs/guides/tools/devvit_cli): `npm install -g devvit` or use the project devDependency
- A test subreddit where you are a moderator
- Reddit developer login: [developers.reddit.com/new](https://developers.reddit.com/new) or `devvit login`

### Install dependencies

```bash
cd ModPlaybook
npm install
```

### Upload & playtest

```bash
devvit login
npm run upload
devvit playtest r/YOUR_TEST_SUB
```

### First-time setup (60 seconds)

1. Install **moddesk** on your sub from the app directory.
2. Open the **subreddit mod menu** (shield) → **Create / Open ModDesk Board**.
3. Pin the board post for your team.
4. On any post → mod menu → **Add to board**.
5. Configure report velocity under **app installation settings** (optional).

---

## Mod menu actions

| Location | Action |
|----------|--------|
| Subreddit | Create / Open ModDesk Board |
| Subreddit | Update handoff note |
| Subreddit | Export board (wiki backup) |
| Post / Comment | Add to board |
| Post / Comment | Resolve watch |
| Post / Comment | Snooze 24h |
| Post / Comment | Risk summary |

---

## Report velocity settings

Configurable per subreddit (installation settings):

- **Show warning on hot posts** — on/off
- **Reports threshold (X)** — e.g. 3
- **Time window in minutes (Y)** — e.g. 10

A post is **hot** when it receives **X or more reports within Y minutes**. The board shows on active watches; **Risk summary** on a post shows the count in a toast.

---

## Data & limitations

- All data is stored in **Devvit Redis**, scoped to your sub’s app installation.
- **Uninstalling or reinstalling the app clears watches and handoff data.**
- Use **Export board** to copy markdown for your sub wiki as a backup.
- ModDesk does not replace mod queue, AutoModerator, or Toolbox.

---

## Hackathon demo script (60s)

1. Create board (one click).
2. Add two posts to the board from the mod menu.
3. Update handoff note.
4. Show Risk summary on a post (or explain velocity settings).
5. Resolve one watch → refresh board.
6. Mention export for wiki backup.

---

## Project structure

```
src/
  main.tsx      # entry
  board.tsx     # custom post UI
  menus.tsx     # mod menu + triggers
  forms.ts      # add watch, handoff forms
  storage.ts    # Redis watch/handoff logic
  velocity.ts   # report sliding window
  settings.ts   # installation settings
```

---

## License

MIT — hackathon submission.
