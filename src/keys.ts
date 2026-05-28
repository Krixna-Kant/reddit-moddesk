export const KEYS = {
  boardPostId: 'moddesk:boardPostId',
  handoff: 'moddesk:handoff',
  exportPreview: 'moddesk:export:preview',
  watch: (id: string) => `moddesk:watch:${id}`,
  watchIdsActive: 'moddesk:watchids:active',
  watchIdsResolved: 'moddesk:watchids:resolved',
  reports: (postId: string) => `moddesk:reports:${postId}`,
} as const;
