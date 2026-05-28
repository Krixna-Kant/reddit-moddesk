import type { RedisClient } from '@devvit/public-api';
import type { BoardData, HandoffNote, WatchItem } from './types.js';
import { KEYS } from './keys.js';

const MAX_RESOLVED = 5;
const SNOOZE_MS = 24 * 60 * 60 * 1000;

function parseIds(raw: string | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function loadWatch(redis: RedisClient, id: string): Promise<WatchItem | null> {
  const raw = await redis.get(KEYS.watch(id));
  if (!raw) return null;
  return JSON.parse(raw) as WatchItem;
}

async function saveWatch(redis: RedisClient, watch: WatchItem): Promise<void> {
  await redis.set(KEYS.watch(watch.id), JSON.stringify(watch));
}

function isEffectivelyActive(watch: WatchItem, now: number): boolean {
  if (watch.status === 'resolved') return false;
  if (watch.status === 'snoozed' && watch.snoozeUntil && watch.snoozeUntil > now) {
    return false;
  }
  if (watch.status === 'snoozed' && watch.snoozeUntil && watch.snoozeUntil <= now) {
    return true;
  }
  return watch.status === 'active' || watch.status === 'snoozed';
}

export async function getBoardPostId(redis: RedisClient): Promise<string | undefined> {
  return redis.get(KEYS.boardPostId);
}

export async function setBoardPostId(redis: RedisClient, postId: string): Promise<void> {
  await redis.set(KEYS.boardPostId, postId);
}

export async function getHandoff(redis: RedisClient): Promise<HandoffNote | null> {
  const raw = await redis.get(KEYS.handoff);
  if (!raw) return null;
  return JSON.parse(raw) as HandoffNote;
}

export async function setHandoff(
  redis: RedisClient,
  text: string,
  updatedBy: string
): Promise<void> {
  const note: HandoffNote = {
    text: text.trim(),
    updatedBy,
    updatedAt: Date.now(),
  };
  await redis.set(KEYS.handoff, JSON.stringify(note));
}

export async function loadBoardData(redis: RedisClient): Promise<BoardData> {
  const now = Date.now();
  const activeIds = parseIds(await redis.get(KEYS.watchIdsActive));
  const resolvedIds = parseIds(await redis.get(KEYS.watchIdsResolved));

  const active: WatchItem[] = [];
  for (const id of activeIds) {
    const watch = await loadWatch(redis, id);
    if (watch && isEffectivelyActive(watch, now)) {
      active.push(watch);
    }
  }
  active.sort((a, b) => b.addedAt - a.addedAt);

  const resolved: WatchItem[] = [];
  for (const id of resolvedIds.slice(0, MAX_RESOLVED)) {
    const watch = await loadWatch(redis, id);
    if (watch && watch.status === 'resolved') {
      resolved.push(watch);
    }
  }
  resolved.sort((a, b) => (b.resolvedAt ?? 0) - (a.resolvedAt ?? 0));

  const exportPreview = (await redis.get(KEYS.exportPreview)) ?? null;

  return {
    handoff: await getHandoff(redis),
    active,
    resolved,
    exportPreview,
  };
}

export async function addPostWatch(
  redis: RedisClient,
  params: {
    postId: string;
    titleSnapshot: string;
    reason: string;
    addedBy: string;
    permalink?: string;
  }
): Promise<WatchItem> {
  const id = `post:${params.postId}:${Date.now()}`;
  const watch: WatchItem = {
    id,
    targetType: 'post',
    postId: params.postId,
    titleSnapshot: params.titleSnapshot,
    reason: params.reason,
    addedBy: params.addedBy,
    addedAt: Date.now(),
    status: 'active',
    permalink: params.permalink,
  };
  await saveWatch(redis, watch);
  const ids = parseIds(await redis.get(KEYS.watchIdsActive));
  if (!ids.includes(id)) {
    ids.unshift(id);
    await redis.set(KEYS.watchIdsActive, JSON.stringify(ids));
  }
  return watch;
}

export async function findActiveWatchForPost(
  redis: RedisClient,
  postId: string
): Promise<WatchItem | null> {
  const ids = parseIds(await redis.get(KEYS.watchIdsActive));
  for (const id of ids) {
    const watch = await loadWatch(redis, id);
    if (watch?.postId === postId && watch.status !== 'resolved') {
      return watch;
    }
  }
  return null;
}

export async function resolveWatch(
  redis: RedisClient,
  watchId: string,
  resolvedBy: string
): Promise<boolean> {
  const watch = await loadWatch(redis, watchId);
  if (!watch) return false;

  watch.status = 'resolved';
  watch.resolvedAt = Date.now();
  watch.resolvedBy = resolvedBy;
  await saveWatch(redis, watch);

  const activeIds = parseIds(await redis.get(KEYS.watchIdsActive)).filter((id) => id !== watchId);
  await redis.set(KEYS.watchIdsActive, JSON.stringify(activeIds));

  const resolvedIds = parseIds(await redis.get(KEYS.watchIdsResolved));
  resolvedIds.unshift(watchId);
  await redis.set(KEYS.watchIdsResolved, JSON.stringify(resolvedIds.slice(0, MAX_RESOLVED)));

  return true;
}

export async function resolveWatchForPost(
  redis: RedisClient,
  postId: string,
  resolvedBy: string
): Promise<boolean> {
  const watch = await findActiveWatchForPost(redis, postId);
  if (!watch) return false;
  return resolveWatch(redis, watch.id, resolvedBy);
}

export async function snoozeWatchForPost(
  redis: RedisClient,
  postId: string
): Promise<boolean> {
  const watch = await findActiveWatchForPost(redis, postId);
  if (!watch) return false;

  watch.status = 'snoozed';
  watch.snoozeUntil = Date.now() + SNOOZE_MS;
  await saveWatch(redis, watch);
  return true;
}

export async function buildExportMarkdown(redis: RedisClient): Promise<string> {
  const data = await loadBoardData(redis);
  const lines: string[] = [
    '# ModDesk Export',
    '',
    `Generated: ${new Date().toISOString()}`,
    '',
    '## Handoff',
    data.handoff?.text?.trim() ? data.handoff.text : '_No handoff note._',
    '',
    '## Active watches',
  ];

  if (data.active.length === 0) {
    lines.push('_None_');
  } else {
    for (const w of data.active) {
      lines.push(
        `- **${w.titleSnapshot}** — ${w.reason} (by u/${w.addedBy}, ${new Date(w.addedAt).toLocaleString()})`
      );
      if (w.postId) lines.push(`  - post: \`${w.postId}\``);
    }
  }

  lines.push('', '## Recently resolved');
  if (data.resolved.length === 0) {
    lines.push('_None_');
  } else {
    for (const w of data.resolved) {
      lines.push(`- ${w.titleSnapshot} (resolved by u/${w.resolvedBy ?? 'unknown'})`);
    }
  }

  lines.push(
    '',
    '---',
    '_Paste into your subreddit wiki for backup. Redis data resets if the app is reinstalled._'
  );
  return lines.join('\n');
}

export async function setExportPreview(redis: RedisClient, markdown: string): Promise<void> {
  await redis.set(KEYS.exportPreview, markdown);
}
