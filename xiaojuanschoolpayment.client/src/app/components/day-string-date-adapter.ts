import { Injectable, Provider } from '@angular/core';
import { DateAdapter, MAT_DATE_FORMATS, MatDateFormats } from '@angular/material/core';

/**
 * Dates as 'yyyy-MM-dd' strings for the Material datepicker (user report 2026-12-03). The native `<input type="date">` shows today's
 * date in Safari when it is empty, so an order looked filled in while its start date was empty and the end date never appeared. With
 * this adapter the datepicker reads and writes the same 'yyyy-MM-dd' strings the forms already use, shows an empty field as empty,
 * and labels dates in Chinese with the weekday (2026-12-06 周日). Add `DAY_STRING_DATE_PROVIDERS` to a component's providers.
 */

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const LONG_WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
const SHORT_WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const INVALID = 'invalid';

const pad = (value: number) => (value < 10 ? `0${value}` : `${value}`);

function parts(value: string): [number, number, number] | null {
  const match = /^\s*(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})/.exec(value || '');
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? [year, month - 1, day] : null;
}

function build(year: number, month: number, day: number): string {
  const date = new Date(year, month, day);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

@Injectable()
export class DayStringDateAdapter extends DateAdapter<string> {
  private split(date: string): [number, number, number] {
    return parts(date) ?? [1970, 0, 1];
  }

  getYear(date: string): number { return this.split(date)[0]; }
  getMonth(date: string): number { return this.split(date)[1]; }
  getDate(date: string): number { return this.split(date)[2]; }
  getDayOfWeek(date: string): number {
    const [year, month, day] = this.split(date);
    return new Date(year, month, day).getDay();
  }
  getMonthNames(): string[] { return Array.from({ length: 12 }, (_, index) => `${index + 1}月`); }
  getDateNames(): string[] { return Array.from({ length: 31 }, (_, index) => `${index + 1}`); }
  getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[] { return style === 'long' ? LONG_WEEKDAYS : SHORT_WEEKDAYS; }
  getYearName(date: string): string { return `${this.getYear(date)}`; }
  /** Weeks start on Sunday: students arrive on Sunday, so the arrival day starts each calendar row. */
  getFirstDayOfWeek(): number { return 0; }
  getNumDaysInMonth(date: string): number {
    const [year, month] = this.split(date);
    return new Date(year, month + 1, 0).getDate();
  }
  clone(date: string): string { return date; }
  createDate(year: number, month: number, date: number): string { return build(year, month, date); }
  today(): string {
    const now = new Date();
    return build(now.getFullYear(), now.getMonth(), now.getDate());
  }
  parse(value: unknown): string | null {
    if (value == null || value === '') return null;
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? INVALID : build(value.getFullYear(), value.getMonth(), value.getDate());
    const found = parts(String(value));
    return found ? build(found[0], found[1], found[2]) : INVALID;
  }
  format(date: string, displayFormat: string): string {
    if (!this.isValid(date)) return '';
    const [year, month, day] = this.split(date);
    if (displayFormat === 'monthYear') return `${year}年${month + 1}月`;
    if (displayFormat === 'long') return `${year}年${month + 1}月${day}日 ${WEEKDAYS[this.getDayOfWeek(date)]}`;
    return `${year}-${pad(month + 1)}-${pad(day)} ${WEEKDAYS[this.getDayOfWeek(date)]}`;
  }
  addCalendarYears(date: string, years: number): string { return this.addCalendarMonths(date, years * 12); }
  addCalendarMonths(date: string, months: number): string {
    const [year, month, day] = this.split(date);
    const target = new Date(year, month + months, 1);
    const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    return build(target.getFullYear(), target.getMonth(), Math.min(day, last));
  }
  addCalendarDays(date: string, days: number): string {
    const [year, month, day] = this.split(date);
    return build(year, month, day + days);
  }
  toIso8601(date: string): string { return date; }
  override deserialize(value: unknown): string | null {
    if (value == null || value === '') return null;
    if (typeof value === 'string') {
      const found = parts(value);
      return found ? build(found[0], found[1], found[2]) : INVALID;
    }
    return super.deserialize(value);
  }
  isDateInstance(value: unknown): boolean { return typeof value === 'string'; }
  isValid(date: string): boolean { return typeof date === 'string' && parts(date) !== null; }
  invalid(): string { return INVALID; }
}

export const DAY_STRING_DATE_FORMATS: MatDateFormats = {
  parse: { dateInput: 'input' },
  display: { dateInput: 'input', monthYearLabel: 'monthYear', dateA11yLabel: 'long', monthYearA11yLabel: 'monthYear' },
};

export const DAY_STRING_DATE_PROVIDERS: Provider[] = [
  { provide: DateAdapter, useClass: DayStringDateAdapter },
  { provide: MAT_DATE_FORMATS, useValue: DAY_STRING_DATE_FORMATS },
];
