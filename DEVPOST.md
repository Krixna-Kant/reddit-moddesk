# ModDesk — Devpost submission draft

## Tool overview

ModDesk is a Reddit-native mod operations board for Devvit. Moderators track **open watches** (posts that need eyes), a **one-line handoff note** for the next mod, and optional **report velocity** warnings — all from the mod menu, backed by Redis.

**Setup (60 seconds):** Install the app → subreddit mod menu → **Create / Open ModDesk Board** → pin the post → add watches from any thread via **Add to board**.

## How mods use it

| Action | Where |
|--------|--------|
| Create/open board | Subreddit mod menu |
| Update handoff | Subreddit mod menu |
| Export for wiki backup | Subreddit mod menu |
| Add / resolve / snooze watch | Post or comment mod menu |
| Risk summary | Post or comment mod menu |

## Project impact

**Communities:** r/worldnews, r/AskReddit, r/learnprogramming (any multi-mod, multi-timezone sub).

**Benefits:**
- Night mod leaves context on the board; day mod reads it in ~30 seconds instead of Discord + modmail archaeology.
- Fewer duplicate actions on the same thread.
- Report velocity highlights posts that may need priority (configurable X reports / Y minutes).

## Why not a sticky post?

Sticky posts are static and hand-edited. ModDesk rows are created via **menu actions**, stored in **Redis**, support **snooze/resolve**, and optional **velocity** flags.

## Limitations (honest)

- Data is scoped to the app installation; **reinstall clears the board**.
- Use **Export board** to copy markdown to your sub wiki for backup.

## Developer platform feedback

(Optional — complete Reddit’s developer satisfaction survey for the feedback prize.)
