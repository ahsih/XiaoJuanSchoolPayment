import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, forwardRef } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

export interface SearchSelectOption {
  value: string;
  label: string;
}

/**
 * A select you can type into (user request 2026-12-01: long lists such as schools must be searchable). Works as a form control
 * whose value is the option's value; typing filters the list by any part of the label; leaving the field without picking keeps
 * the previous choice.
 */
@Component({
  selector: 'app-search-select',
  standalone: true,
  imports: [CommonModule, FormsModule, MatAutocompleteModule, MatFormFieldModule, MatIconModule, MatInputModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SearchSelectComponent), multi: true }],
  template: `
    <mat-form-field appearance="outline" class="search-select">
      <mat-label>{{ label }}</mat-label>
      <input matInput [required]="required" [disabled]="disabled" [(ngModel)]="text" (ngModelChange)="filter()"
        [matAutocomplete]="auto" (focus)="onFocus()" (blur)="onBlur()" [placeholder]="placeholder" autocomplete="off" />
      <mat-icon matSuffix>{{ text ? 'search' : 'expand_more' }}</mat-icon>
      <mat-autocomplete #auto="matAutocomplete" (optionSelected)="pick($event)" [displayWith]="display" [hideSingleSelectionIndicator]="true">
        <mat-option *ngIf="allowEmpty" [value]="''">{{ emptyLabel }}</mat-option>
        <mat-option *ngFor="let option of filtered; trackBy: trackOption" [value]="option.value">{{ option.label }}</mat-option>
        <mat-option *ngIf="!filtered.length" disabled>没有找到“{{ text }}”</mat-option>
      </mat-autocomplete>
      <mat-hint *ngIf="hint">{{ hint }}</mat-hint>
    </mat-form-field>
  `,
  styles: [':host { display: block; min-width: 0; } .search-select { width: 100%; }'],
})
export class SearchSelectComponent implements ControlValueAccessor, OnChanges {
  @Input() label = '';
  @Input() placeholder = '输入文字搜索';
  @Input() hint = '';
  @Input() required = false;
  @Input() allowEmpty = false;
  @Input() emptyLabel = '未选择';
  @Input() options: SearchSelectOption[] = [];

  text = '';
  filtered: SearchSelectOption[] = [];
  disabled = false;
  private value = '';
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  /** The autocomplete writes the picked value into the input; show its label instead. */
  readonly display = (value: string | null): string => this.labelOf(value ?? '') || (value ?? '');
  readonly trackOption =(_: number, option: SearchSelectOption) => option.value;

  ngOnChanges(): void {
    // Options may arrive after the value (the school list loads later): show the chosen label once it is known.
    this.text = this.labelOf(this.value);
    this.filtered = this.options;
  }

  writeValue(value: string | null): void {
    this.value = value ?? '';
    this.text = this.labelOf(this.value);
    this.filtered = this.options;
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
  }

  onFocus(): void {
    // Show the whole list on focus, even with a choice already made.
    this.filtered = this.options;
  }

  filter(): void {
    const term = this.text.trim().toLowerCase();
    this.filtered = term ? this.options.filter((option) => option.label.toLowerCase().includes(term)) : this.options;
  }

  pick(event: MatAutocompleteSelectedEvent): void {
    this.value = `${event.option.value ?? ''}`;
    this.text = this.labelOf(this.value);
    this.filtered = this.options;
    this.onChange(this.value);
    this.onTouched();
  }

  onBlur(): void {
    // Typing alone never changes the value; restore the chosen label unless an option is being clicked (blur comes first).
    setTimeout(() => {
      this.text = this.labelOf(this.value);
      this.onTouched();
    }, 150);
  }

  private labelOf(value: string): string {
    return this.options.find((option) => option.value === value)?.label ?? '';
  }
}
