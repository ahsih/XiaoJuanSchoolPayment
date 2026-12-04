import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { UkQuoteAmount, UkQuoteSheet, ukAmountText, ukEmphasisRuns, ukMoney } from './uk-quote-sheet';

/** Web version of the UK quote image: the same sheet rows, laid out as responsive tables. */
@Component({
  selector: 'app-uk-quote-sheet',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './uk-quote-sheet.component.html',
  styleUrl: './uk-quote-sheet.component.css',
})
export class UkQuoteSheetComponent {
  @Input({ required: true }) sheet!: UkQuoteSheet;

  readonly money = ukMoney;

  amountText(amount: UkQuoteAmount): string {
    return ukAmountText(amount);
  }

  amountClass(amount: UkQuoteAmount): string {
    return typeof amount === 'number' ? 'amount' : amount === 'included' ? 'amount included' : 'amount na';
  }

  lines(text: string) {
    return text.split('\n').map(line => ukEmphasisRuns(line));
  }

  /** 02 is 费用包含 unless the sheet has none (GEC shows it under the fee rows). */
  get hasIncludes(): boolean {
    return this.sheet.includeRows.length > 0;
  }

  get sectionOptionalNumber(): string {
    return this.hasIncludes ? '03' : '02';
  }

  get sectionNotesNumber(): string {
    return `0${2 + (this.hasIncludes ? 1 : 0) + (this.sheet.optionalRows.length ? 1 : 0)}`;
  }
}
