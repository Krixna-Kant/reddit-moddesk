import { Devvit, SettingScope } from '@devvit/public-api';

export function registerSettings(): void {
  Devvit.addSettings([
    {
      type: 'group',
      label: 'Report velocity (optional)',
      fields: [
        {
          name: 'velocityEnabled',
          type: 'boolean',
          label: 'Show warning on hot posts',
          helpText: 'Highlights watches when report count exceeds threshold in the time window.',
          defaultValue: true,
          scope: SettingScope.Installation,
        },
        {
          name: 'velocityReportCount',
          type: 'number',
          label: 'Reports threshold (X)',
          helpText: 'Show warning after this many reports in the window.',
          defaultValue: 3,
          scope: SettingScope.Installation,
        },
        {
          name: 'velocityWindowMinutes',
          type: 'number',
          label: 'Time window in minutes (Y)',
          helpText: 'Count reports received within this many minutes.',
          defaultValue: 10,
          scope: SettingScope.Installation,
        },
      ],
    },
  ]);
}
