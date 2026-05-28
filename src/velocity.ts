import type { RedisClient } from '@devvit/public-api';
import type { VelocitySettings } from './types.js';
import { KEYS } from './keys.js';

type SettingsContext = {
  get(name: string): Promise<string | number | boolean | undefined>;
};

export async function getVelocitySettings(
  settings: SettingsContext
): Promise<VelocitySettings> {
  const enabled = await settings.get('velocityEnabled');
  const reportCount = await settings.get('velocityReportCount');
  const windowMinutes = await settings.get('velocityWindowMinutes');
  return {
    enabled: enabled !== false,
    reportCount: typeof reportCount === 'number' ? reportCount : 3,
    windowMinutes: typeof windowMinutes === 'number' ? windowMinutes : 10,
  };
}

export async function recordReport(
  redis: RedisClient,
  postId: string,
  windowMinutes: number
): Promise<number> {
  const key = KEYS.reports(postId);
  const now = Date.now();
  const raw = await redis.get(key);
  const cutoff = now - windowMinutes * 60 * 1000;
  const timestamps: number[] = raw ? (JSON.parse(raw) as number[]) : [];
  const filtered = [...timestamps.filter((t) => t > cutoff), now];
  await redis.set(key, JSON.stringify(filtered));
  return filtered.length;
}

export async function getReportCount(
  redis: RedisClient,
  postId: string,
  windowMinutes: number
): Promise<number> {
  const key = KEYS.reports(postId);
  const raw = await redis.get(key);
  if (!raw) return 0;
  const now = Date.now();
  const cutoff = now - windowMinutes * 60 * 1000;
  const timestamps = JSON.parse(raw) as number[];
  return timestamps.filter((t) => t > cutoff).length;
}

export function isVelocityHot(count: number, threshold: number): boolean {
  return threshold > 0 && count >= threshold;
}
