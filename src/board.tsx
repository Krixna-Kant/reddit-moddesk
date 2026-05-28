import { Devvit, useState } from '@devvit/public-api';
import { loadBoardData } from './storage.js';
import { getReportCount, getVelocitySettings, isVelocityHot } from './velocity.js';
import type { BoardData, WatchItem } from './types.js';

type ActiveWatchRow = WatchItem & { hot: boolean; snoozed: boolean };
type BoardView = BoardData & { active: ActiveWatchRow[] };

function formatAgo(ms: number): string {
  const sec = Math.floor((Date.now() - ms) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

function WatchRow(props: {
  title: string;
  reason: string;
  addedBy: string;
  addedAt: number;
  hot: boolean;
  snoozed: boolean;
}): JSX.Element {
  const flag = props.hot ? ' ⚠️' : props.snoozed ? ' 💤' : '';
  return (
    <vstack gap="small" padding="small">
      <text weight="bold" size="medium">
        {props.title}
        {flag}
      </text>
      <text size="small">{props.reason}</text>
      <text size="xsmall" color="secondary">
        u/{props.addedBy} · {formatAgo(props.addedAt)}
      </text>
    </vstack>
  );
}

export function registerBoardPostType(): void {
  Devvit.addCustomPostType({
    name: 'ModDesk Board',
    description: 'Live mod operations board — open watches and handoff notes.',
    height: 'tall',
    render: (context) => {
      const [boardState] = useState(async () => {
        const data = await loadBoardData(context.redis);
        const velocity = await getVelocitySettings(context.settings);

        const activeWithHot: ActiveWatchRow[] = await Promise.all(
          data.active.map(async (w) => {
            let hot = false;
            if (velocity.enabled && w.postId) {
              const count = await getReportCount(
                context.redis,
                w.postId,
                velocity.windowMinutes
              );
              hot = isVelocityHot(count, velocity.reportCount);
            }
            const snoozed =
              w.status === 'snoozed' && !!w.snoozeUntil && w.snoozeUntil > Date.now();
            return { ...w, hot, snoozed };
          })
        );

        return { ...data, active: activeWithHot } as BoardView;
      });

      const board = boardState as BoardView | undefined;

      if (!board) {
        return (
          <blocks height="tall">
            <vstack alignment="center middle" height="100%" padding="large">
              <text>Loading ModDesk board…</text>
            </vstack>
          </blocks>
        );
      }

      const handoffText = board.handoff?.text?.trim()
        ? board.handoff.text
        : 'No handoff note yet. Use subreddit menu → Update handoff note.';

      return (
        <blocks height="tall">
          <vstack gap="medium" padding="medium">
            <text style="heading" size="xlarge">
              ModDesk
            </text>
            <text size="small" color="secondary">
              Reddit-native open items board. Add watches from any post via the mod menu.
            </text>

            <vstack gap="small" padding="small" backgroundColor="#1a1a2e">
              <text weight="bold">Handoff</text>
              <text size="small">{handoffText}</text>
              {board.handoff ? (
                <text size="xsmall" color="secondary">
                  u/{board.handoff.updatedBy} · {formatAgo(board.handoff.updatedAt)}
                </text>
              ) : null}
            </vstack>

            <text weight="bold" size="large">
              Active watches ({board.active.length})
            </text>
            {board.active.length === 0 ? (
              <text size="small" color="secondary">
                No open watches. Right-click a post → Add to ModDesk.
              </text>
            ) : (
              (board.active as ActiveWatchRow[]).map((w) => (
                <WatchRow
                  title={w.titleSnapshot}
                  reason={w.reason}
                  addedBy={w.addedBy}
                  addedAt={w.addedAt}
                  hot={w.hot}
                  snoozed={w.snoozed}
                />
              ))
            )}

            <text weight="bold" size="medium">
              Recently resolved
            </text>
            {board.resolved.length === 0 ? (
              <text size="small" color="secondary">
                None yet.
              </text>
            ) : (
              board.resolved.map((w) => (
                <text size="small">
                  ✓ {w.titleSnapshot} — u/{w.resolvedBy ?? '?'}
                </text>
              ))
            )}

            {board.exportPreview ? (
              <vstack gap="small" padding="small" backgroundColor="#1a2e1a">
                <text weight="bold">Export preview</text>
                <text size="xsmall">{board.exportPreview.slice(0, 800)}</text>
                {board.exportPreview.length > 800 ? (
                  <text size="xsmall" color="secondary">
                    …truncated on board; use Export menu for full text in toast/wiki paste.
                  </text>
                ) : null}
              </vstack>
            ) : null}

            <text size="xsmall" color="secondary">
              Refresh the page after menu actions to see updates. Data is stored per app
              install (see README).
            </text>
          </vstack>
        </blocks>
      );
    },
  });
}
