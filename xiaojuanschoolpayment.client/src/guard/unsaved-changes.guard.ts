import { CanDeactivateFn } from '@angular/router';

/** An editor page that knows whether it holds edits that are not saved yet. */
export interface HasUnsavedChanges {
  readonly hasUnsavedChanges: boolean;
}

export const UNSAVED_CHANGES_MESSAGE = '有修改还没有保存，离开后这些修改会丢失。确定要离开吗？';

/**
 * Asks before leaving an editor with unsaved edits (a menu click, the back button or another link), so a mistaken click no longer
 * throws work away. Closing or reloading the browser tab is covered by each editor's beforeunload handler.
 */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) =>
  !component?.hasUnsavedChanges || window.confirm(UNSAVED_CHANGES_MESSAGE);
