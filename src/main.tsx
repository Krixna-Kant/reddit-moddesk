import { Devvit } from '@devvit/public-api';
import { registerBoardPostType } from './board.js';
import { registerMenuItems, registerTriggers } from './menus.js';
import { registerSettings } from './settings.js';

Devvit.configure({
  redditAPI: true,
  redis: true,
});

registerSettings();
registerBoardPostType();
registerMenuItems();
registerTriggers();

export default Devvit;
