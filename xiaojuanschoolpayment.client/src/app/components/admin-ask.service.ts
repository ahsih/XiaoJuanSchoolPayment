import { CommonModule } from '@angular/common';
import { Component, Injectable, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';

/**
 * In-page confirm and prompt boxes for the employee backend (2026-12-03). window.confirm and window.prompt never show in
 * embedded browser panes (the click then looks dead, see employee-backend.md), and they cannot show a list of what will change.
 */
export interface AskOptions {
  title: string;
  message?: string;
  /** Shown as a short list under the message, for example what publishing will change. */
  lines?: string[];
  okText?: string;
  cancelText?: string;
  /** Red confirm button, for deleting or taking something back. */
  danger?: boolean;
  /** Turns the box into a prompt. */
  input?: {
    label?: string;
    placeholder?: string;
    value?: string;
    required?: boolean;
    type?: 'text' | 'number';
    multiline?: boolean;
  };
}

@Component({
  selector: 'app-admin-ask-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, MatButtonModule, MatDialogModule],
  template: `
    <form class="ask" (ngSubmit)="ok()">
      <h2>{{ data.title }}</h2>
      <p class="ask-message" *ngIf="data.message">{{ data.message }}</p>
      <ul class="ask-lines" *ngIf="data.lines?.length">
        <li *ngFor="let line of data.lines">{{ line }}</li>
      </ul>
      <label class="ask-input" *ngIf="data.input as input">
        <span *ngIf="input.label">{{ input.label }}</span>
        <textarea *ngIf="input.multiline !== false && input.type !== 'number'; else single" name="value" rows="3" [(ngModel)]="value"
                  [placeholder]="input.placeholder || ''" cdkFocusInitial (keydown.control.enter)="ok()" (keydown.meta.enter)="ok()"></textarea>
        <ng-template #single>
          <input name="value" [type]="input.type || 'text'" [(ngModel)]="value" [placeholder]="input.placeholder || ''" cdkFocusInitial />
        </ng-template>
      </label>
      <p class="ask-error" *ngIf="error">{{ error }}</p>
      <div class="ask-actions">
        <button mat-button type="button" (click)="close(null)">{{ data.cancelText || '取消' }}</button>
        <button mat-flat-button type="submit" [class.danger]="data.danger">{{ data.okText || '确定' }}</button>
      </div>
    </form>
  `,
  styles: [`
    .ask { padding: 20px 22px 16px; max-width: 520px; font-family: inherit; }
    h2 { margin: 0 0 8px; font-size: 1.08rem; color: #17324a; }
    .ask-message { margin: 0 0 10px; color: #42566a; line-height: 1.6; white-space: pre-line; }
    .ask-lines { margin: 0 0 12px; padding: 8px 12px 8px 26px; background: #f5f8fa; border-radius: 8px; color: #24394d; line-height: 1.65; max-height: 260px; overflow: auto; }
    .ask-input { display: grid; gap: 4px; margin-bottom: 8px; color: #42566a; font-size: .9rem; }
    .ask-input textarea, .ask-input input { width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid #c7d3dc; border-radius: 8px; font: inherit; }
    .ask-error { margin: 0 0 8px; color: #b3261e; font-size: .88rem; }
    .ask-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }
    .ask-actions .danger { --mdc-filled-button-container-color: #b3261e; --mat-button-filled-container-color: #b3261e; background-color: #b3261e; color: #fff; }
  `],
})
export class AdminAskDialogComponent {
  readonly data = inject<AskOptions>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<AdminAskDialogComponent, string | boolean | null>);
  value = this.data.input?.value ?? '';
  error = '';

  ok(): void {
    if (!this.data.input) {
      this.ref.close(true);
      return;
    }
    const text = String(this.value ?? '').trim();
    if (this.data.input.required !== false && !text) {
      this.error = '请先填写';
      return;
    }
    this.ref.close(text);
  }

  close(result: null): void {
    this.ref.close(result);
  }
}

@Injectable({ providedIn: 'root' })
export class AdminAskService {
  private readonly dialog = inject(MatDialog);

  /** Resolves true only when the employee clicks the confirm button. */
  async confirm(options: AskOptions): Promise<boolean> {
    const ref = this.dialog.open(AdminAskDialogComponent, { data: { ...options, input: undefined }, autoFocus: 'dialog', maxWidth: '94vw' });
    return (await firstValueFrom(ref.afterClosed())) === true;
  }

  /** Resolves the trimmed text, or null when cancelled. */
  async prompt(options: AskOptions): Promise<string | null> {
    const ref = this.dialog.open(AdminAskDialogComponent, {
      data: { ...options, input: options.input ?? {} },
      autoFocus: 'first-tabbable',
      maxWidth: '94vw',
    });
    const result = await firstValueFrom(ref.afterClosed());
    return typeof result === 'string' ? result : null;
  }
}
