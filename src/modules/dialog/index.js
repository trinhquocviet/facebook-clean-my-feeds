import { createToggleButton, bindSectionEvents, bindDialogKeys } from './toggle.js';
import { createDialog } from './createDialog.js';

export function buildMoppingDialog(ctx) {
  createToggleButton(ctx);
  createDialog(false, ctx);
  bindSectionEvents(ctx);
  bindDialogKeys(ctx);
}

export {
  createToggleButton,
  bindSectionEvents,
  createDialog,
  bindDialogKeys,
};
