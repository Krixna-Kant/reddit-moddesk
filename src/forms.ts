import { Devvit } from '@devvit/public-api';
import { addPostWatch, setHandoff } from './storage.js';
import { getModUsername, resolveTargetPost } from './helpers.js';

export const addWatchForm = Devvit.createForm(
  {
    title: 'Add to ModDesk',
    description: 'Track this post on the ModDesk board for your team.',
    fields: [
      {
        name: 'reason',
        label: 'Why watch this?',
        type: 'string',
        required: true,
        placeholder: 'e.g. Ongoing drama, needs second opinion',
      },
    ],
    acceptLabel: 'Add watch',
    cancelLabel: 'Cancel',
  },
  async (event, context) => {
    const { reddit, redis, ui } = context;
    const target = await resolveTargetPost(context);
    if (!target) {
      ui.showToast({ text: 'Could not resolve post.', appearance: 'neutral' });
      return;
    }

    const mod = await getModUsername(reddit);
    await addPostWatch(redis, {
      postId: target.postId,
      titleSnapshot: target.title,
      reason: String(event.values.reason).trim() || 'No reason given',
      addedBy: mod,
      permalink: target.permalink,
    });

    ui.showToast({
      text: `Added to ModDesk: ${target.title.slice(0, 40)}…`,
      appearance: 'success',
    });
  }
);

export const handoffForm = Devvit.createForm(
  {
    title: 'Update handoff note',
    description: 'One short note for the next mod (intentionally simple).',
    fields: [
      {
        name: 'text',
        label: 'Handoff',
        type: 'paragraph',
        required: false,
        placeholder: 'Overnight: watch election thread and u/example…',
      },
    ],
    acceptLabel: 'Save',
    cancelLabel: 'Cancel',
  },
  async (event, context) => {
    const { reddit, redis, ui } = context;
    const mod = await getModUsername(reddit);
    const text = String(event.values.text ?? '').trim();
    await setHandoff(redis, text, mod);
    ui.showToast({ text: 'Handoff note saved.', appearance: 'success' });
  }
);

