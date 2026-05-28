export type WatchStatus = 'active' | 'snoozed' | 'resolved';

export type WatchItem = {
  id: string;
  targetType: 'post' | 'user';
  postId?: string;
  username?: string;
  titleSnapshot: string;
  reason: string;
  addedBy: string;
  addedAt: number;
  status: WatchStatus;
  snoozeUntil?: number;
  resolvedAt?: number;
  resolvedBy?: string;
  permalink?: string;
};

export type HandoffNote = {
  text: string;
  updatedBy: string;
  updatedAt: number;
};

export type VelocitySettings = {
  enabled: boolean;
  reportCount: number;
  windowMinutes: number;
};

export type BoardData = {
  handoff: HandoffNote | null;
  active: WatchItem[];
  resolved: WatchItem[];
  exportPreview: string | null;
};
