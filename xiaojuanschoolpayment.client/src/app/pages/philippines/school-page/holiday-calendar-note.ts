/**
 * Holiday tables on every school page (user decision 2026-12-02): the same note under every table, and each
 * holiday shows its weekday so a student sees at once whether it falls on a class day. Never add "周末不影响上课":
 * some schools teach or test on Saturdays. Pure data and functions, shared with the overseas pages and the mini program.
 */
export const HOLIDAY_CALENDAR_NOTE =
  '假期表仅供参考，可能未包含当地政府临时宣布的假期，具体以学校通知为准。假期停课，学校不补课、不退差价；部分学校会另行安排补课，请提前和顾问老师确认。';

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/** 周X of a date, or '' when the date does not exist. */
export function weekdayOf(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? WEEKDAYS[date.getUTCDay()] : '';
}

/**
 * The weekday label of a holiday's `day` text: '1日' → 周五, '25–27日' → 周四至周六, '9日或10日' → 周二或周三,
 * '3/25' → 周四. Other text gets no label.
 */
export function holidayWeekday(year: number, month: number, day: string): string {
  const slash = /^(\d{1,2})\/(\d{1,2})$/.exec(day.trim());
  if (slash) return weekdayOf(year, Number(slash[1]), Number(slash[2]));
  const range = /^(\d{1,2})日?[–-](\d{1,2})日$/.exec(day.trim());
  if (range) {
    const from = weekdayOf(year, month, Number(range[1]));
    const to = weekdayOf(year, month, Number(range[2]));
    return from && to ? `${from}至${to}` : '';
  }
  const either = /^(\d{1,2})日或(\d{1,2})日$/.exec(day.trim());
  if (either) {
    const first = weekdayOf(year, month, Number(either[1]));
    const second = weekdayOf(year, month, Number(either[2]));
    return first && second ? `${first}或${second}` : '';
  }
  const single = /^(\d{1,2})日$/.exec(day.trim());
  return single ? weekdayOf(year, month, Number(single[1])) : '';
}

/** The date followed by its weekday, for plain-text lists such as the mini program: '1日' → '1日 周五'. */
export function holidayDayWithWeekday(year: number, month: number, day: string): string {
  const weekday = holidayWeekday(year, month, day);
  return weekday ? `${day} ${weekday}` : day;
}
