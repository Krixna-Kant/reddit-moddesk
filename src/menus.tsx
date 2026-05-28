import { Devvit, type Context } from '@devvit/public-api';
import {
  buildExportMarkdown,
  findActiveWatchForPost,
  getBoardPostId,
  resolveWatchForPost,
  setBoardPostId,
  setExportPreview,
  snoozeWatchForPost,
} from './storage.js';
import { addWatchForm, handoffForm } from './forms.js';
import { getModUsername, resolveTargetPost } from './helpers.js';
import {
  getReportCount,
  getVelocitySettings,
  isVelocityHot,
  recordReport,
} from './velocity.js';

const MOD = 'moderator' as const;

async function openOrCreateBoard(context: Context): Promise<void> {
  const { reddit, redis, ui } = context;
  const existingId = await getBoardPostId(redis);

  if (existingId) {
    try {
      const post = await reddit.getPostById(existingId);
      ui.navigateTo(post);
      ui.showToast({ text: 'Opened ModDesk board.', appearance: 'success' });
      return;
    } catch {
      // stale id — recreate
    }
  }

  const sub = await reddit.getCurrentSubreddit();
  const created = await reddit.submitPost({
    title: 'ModDesk — Mod Operations Board',
    subredditName: sub.name,
    preview: (
      <vstack alignment="center middle" padding="large">
        <text>Loading ModDesk…</text>
      </vstack>
    ),
  });

  await setBoardPostId(redis, created.id);
  const post = await reddit.getPostById(created.id);
  ui.navigateTo(post);
  ui.showToast({
    text: 'ModDesk board created. Pin it for your team.',
    appearance: 'success',
  });
}

export function registerMenuItems(): void {
  Devvit.addMenuItem({
    label: '📋 Create / Open ModDesk Board',
    location: 'subreddit',
    forUserType: MOD,
    onPress: async (_event, context) => {
      await openOrCreateBoard(context);
    },
  });

  Devvit.addMenuItem({
    label: '✏️ ModDesk: Update handoff note',
    location: 'subreddit',
    forUserType: MOD,
    onPress: async (_event, context) => {
      context.ui.showForm(handoffForm);
    },
  });

  Devvit.addMenuItem({
    label: '📤 ModDesk: Export board (wiki backup)',
    location: 'subreddit',
    forUserType: MOD,
    onPress: async (_event, context) => {
      const { redis, ui, reddit } = context;
      const markdown = await buildExportMarkdown(redis);
      await setExportPreview(redis, markdown);
      ui.showToast({
        text: 'Export on board (Export preview). Copy for wiki backup.',
        appearance: 'success',
      });
      const boardId = await getBoardPostId(redis);
      if (boardId) {
        try {
          ui.navigateTo(await reddit.getPostById(boardId));
        } catch {
          /* recreate on next open */
        }
      }
    },
  });

  Devvit.addMenuItem({
    label: '👁 ModDesk: Add to board',
    location: ['post', 'comment'],
    forUserType: MOD,
    onPress: async (_event, context) => {
      const target = await resolveTargetPost(context);
      if (!target) {
        context.ui.showToast({ text: 'Could not resolve post.', appearance: 'neutral' });
        return;
      }
      const existing = await findActiveWatchForPost(context.redis, target.postId);
      if (existing) {
        context.ui.showToast({
          text: 'This post is already on the board.',
          appearance: 'neutral',
        });
        return;
      }
      context.ui.showForm(addWatchForm);
    },
  });

  Devvit.addMenuItem({
    label: '✅ ModDesk: Resolve watch',
    location: ['post', 'comment'],
    forUserType: MOD,
    onPress: async (_event, context) => {
      const { reddit, redis, ui } = context;
      const target = await resolveTargetPost(context);
      if (!target) {
        ui.showToast({ text: 'Could not resolve post.', appearance: 'neutral' });
        return;
      }
      const mod = await getModUsername(reddit);
      const ok = await resolveWatchForPost(redis, target.postId, mod);
      ui.showToast({
        text: ok ? 'Watch resolved.' : 'No active watch for this post.',
        appearance: ok ? 'success' : 'neutral',
      });
    },
  });

  Devvit.addMenuItem({
    label: '💤 ModDesk: Snooze 24h',
    location: ['post', 'comment'],
    forUserType: MOD,
    onPress: async (_event, context) => {
      const target = await resolveTargetPost(context);
      if (!target) {
        context.ui.showToast({ text: 'Could not resolve post.', appearance: 'neutral' });
        return;
      }
      const ok = await snoozeWatchForPost(context.redis, target.postId);
      context.ui.showToast({
        text: ok ? 'Snoozed for 24 hours.' : 'No active watch for this post.',
        appearance: ok ? 'success' : 'neutral',
      });
    },
  });

  Devvit.addMenuItem({
    label: '📊 ModDesk: Risk summary',
    location: ['post', 'comment'],
    forUserType: MOD,
    onPress: async (_event, context) => {
      const { redis, ui, settings } = context;
      const target = await resolveTargetPost(context);
      if (!target) {
        ui.showToast({ text: 'Could not resolve post.', appearance: 'neutral' });
        return;
      }

      const velocity = await getVelocitySettings(settings);
      if (!velocity.enabled) {
        ui.showToast({ text: 'Report velocity is disabled in app settings.', appearance: 'neutral' });
        return;
      }

      const count = await getReportCount(redis, target.postId, velocity.windowMinutes);
      const hot = isVelocityHot(count, velocity.reportCount);
      ui.showToast({
        text: `${count} report(s) in ${velocity.windowMinutes}m (threshold: ${velocity.reportCount}).${hot ? ' ⚠️ HOT' : ''}`,
        appearance: hot ? 'neutral' : 'success',
      });
    },
  });
}

export function registerTriggers(): void {
  Devvit.addTrigger({
    event: 'PostReport',
    onEvent: async (event, context) => {
      const postId = event.post?.id;
      if (!postId) return;

      const velocity = await getVelocitySettings(context.settings);
      if (!velocity.enabled) return;

      const count = await recordReport(context.redis, postId, velocity.windowMinutes);
      if (isVelocityHot(count, velocity.reportCount)) {
        console.log(
          `[ModDesk] Post ${postId} is hot: ${count} reports in ${velocity.windowMinutes}m`
        );
      }
    },
  });

  Devvit.addTrigger({
    event: 'AppInstall',
    onEvent: async () => {
      console.log('[ModDesk] Installed. Subreddit mod menu → Create / Open ModDesk Board.');
    },
  });
}
