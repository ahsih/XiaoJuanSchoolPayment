import { CanDeactivateFn } from '@angular/router';

/** An editor page that knows whether it holds edits that are not saved yet. */
export interface HasUnsavedChanges {
  readonly hasUnsavedChanges: boolean;
  /**
   * Optional: ask in the page instead of window.confirm (some browsers, such as in-app panes, never show it, so the click
   * seemed dead). The page shows its own choice and navigates to `nextUrl` itself once the user decides.
   */
  blockLeave?(nextUrl: string): void;
}

export const UNSAVED_CHANGES_MESSAGE = '有修改还没有保存，离开后这些修改会丢失。确定要离开吗？';

/**
 * Asks before leaving an editor with unsaved edits (a menu click, the back button or another link), so a mistaken click no longer
 * throws work away. Closing or reloading the browser tab is covered by each editor's beforeunload handler.
 */
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component, _route, _state, nextState) => {
  if (!component?.hasUnsavedChanges) return true;
  if (component.blockLeave) {
    component.blockLeave(nextState?.url ?? '/admin');
    return false;
  }
  return window.confirm(UNSAVED_CHANGES_MESSAGE);
};
