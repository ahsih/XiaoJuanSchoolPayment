/**
 * Course and room choices for the order editor (user request 2026-12-01): once a school is chosen, its courses and rooms come
 * from the school's published page content (else its price tables), grouped as on the page, with each course's daily schedule
 * and week rules. Dates follow the school rhythm: arrive on Sunday, level test on Monday, leave on the Saturday of the last week.
 * Pure functions, no Angular.
 */

export interface LibraryCourse {
  name: string;
  group: string;
  campus?: string;
  schedule?: string;
  suitable?: string;
  note?: string;
  minimumWeeks?: number;
  allowedWeeks?: number[];
  fixedWeeks?: number;
}

export interface LibraryRoom {
  name: string;
  group: string;
  campus?: string;
  note?: string;
}

export interface LibraryGroup<T> {
  label: string;
  items: T[];
}

type Raw = Record<string, unknown>;

const text = (value: unknown): string | undefined => {
  const result = typeof value === 'string' ? value.trim() : '';
  return result || undefined;
};
const positive = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
const weekList = (...values: unknown[]): number[] | undefined => {
  for (const value of values) {
    if (Array.isArray(value)) {
      const weeks = value.filter((item): item is number => typeof item === 'number' && item > 0);
      if (weeks.length) return [...new Set(weeks)].sort((a, b) => a - b);
    }
  }
  return undefined;
};
const enabledSorted = (items: unknown): Raw[] => (Array.isArray(items) ? items : [])
  .filter((item): item is Raw => !!item && typeof item === 'object' && (item as Raw)['enabled'] !== false && !!text((item as Raw)['name']))
  .sort((a, b) => (Number(a['sortOrder']) || 0) - (Number(b['sortOrder']) || 0));

/** Courses from published page content, else unique names from the price table. */
export function libraryCourses(contentCourses: unknown, lessons: Array<{ name: string; description?: string; note?: string }>): LibraryCourse[] {
  const fromContent = enabledSorted(contentCourses).map((item): LibraryCourse => ({
    name: text(item['name'])!,
    group: text(item['group']) ?? text(item['courseType']) ?? text(item['category']) ?? '课程',
    campus: text(item['campus']),
    schedule: text(item['schedule']),
    suitable: text(item['suitable']),
    note: text(item['note']),
    minimumWeeks: positive(item['minimumWeeks']),
    allowedWeeks: weekList(item['allowedWeeks2027'], item['allowedWeeks']),
    fixedWeeks: positive(item['fixedWeeks']),
  }));
  if (fromContent.length) return distinctNames(fromContent);
  return uniqueByName((lessons ?? []).filter((lesson) => text(lesson.name)).map((lesson): LibraryCourse => ({
    name: lesson.name.trim(),
    group: '课程',
    schedule: text(lesson.description),
    note: text(lesson.note),
  })));
}

/** Rooms from published page content (校内 / 校外 and their groups), else unique names from the price table. */
export function libraryRooms(contentRooms: unknown, rooms: Array<{ name: string; description?: string }>): LibraryRoom[] {
  const fromContent = enabledSorted(contentRooms)
    .filter((item) => item['accommodation'] !== false)
    .map((item): LibraryRoom => {
      const location = text(item['location']);
      const group = text(item['group']);
      return {
        name: text(item['name'])!,
        group: [location, group && group !== location ? group : undefined].filter(Boolean).join(' · ') || '房型',
        campus: text(item['campus']),
        note: text(item['label']) ?? text(item['note']),
      };
    });
  if (fromContent.length) return distinctNames(fromContent.map((room) => (room.note === room.name ? { ...room, note: undefined } : room)));
  return uniqueByName((rooms ?? []).filter((room) => text(room.name)).map((room): LibraryRoom => ({
    name: room.name.trim(),
    group: '房型',
    note: text(room.description),
  })));
}

/** Price-table rows repeat a name once per duration; keep the first. */
function uniqueByName<T extends { name: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => (seen.has(item.name) ? false : (seen.add(item.name), true)));
}

/**
 * Page content may use one name in two groups or campuses (单人房 in two buildings). The order stores the name only, so a
 * repeated name gets its campus and group added, and the two stay distinguishable; exact repeats are dropped.
 */
function distinctNames<T extends { name: string; group: string; campus?: string }>(items: T[]): T[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.name, (counts.get(item.name) ?? 0) + 1);
  const named = items.map((item) => (counts.get(item.name)! > 1
    ? { ...item, name: `${item.name}（${[item.campus, item.group].filter(Boolean).join(' · ')}）` }
    : item));
  return uniqueByName(named);
}

/** Groups in first-seen order; a campus is shown in the group label so 校区 stays visible. */
export function groupItems<T extends { group: string; campus?: string }>(items: T[]): LibraryGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const label = item.campus ? `${item.campus} · ${item.group}` : item.group;
    groups.set(label, [...(groups.get(label) ?? []), item]);
  }
  return [...groups.entries()].map(([label, groupItems]) => ({ label, items: groupItems }));
}

/** Rooms of the course's campus (rooms without a campus fit every campus). */
export function roomsForCampus(rooms: LibraryRoom[], campus: string | undefined): LibraryRoom[] {
  if (!campus) return rooms;
  const matching = rooms.filter((room) => !room.campus || room.campus === campus);
  return matching.length ? matching : rooms;
}

/** The weeks a course needs, in words, or ''. */
export function weekRuleText(course: LibraryCourse | undefined): string {
  if (!course) return '';
  if (course.fixedWeeks) return `固定 ${course.fixedWeeks} 周`;
  if (course.allowedWeeks?.length) return `可选 ${course.allowedWeeks.join('、')} 周`;
  if (course.minimumWeeks) return `最少 ${course.minimumWeeks} 周`;
  return '';
}

/** The weeks to use when a course is picked: kept when allowed, else the nearest allowed value. */
export function weeksForCourse(course: LibraryCourse, current: number): number {
  if (course.fixedWeeks) return course.fixedWeeks;
  if (course.allowedWeeks?.length) {
    return course.allowedWeeks.includes(current) ? current : course.allowedWeeks.find((weeks) => weeks >= current) ?? course.allowedWeeks[course.allowedWeeks.length - 1];
  }
  if (course.minimumWeeks && current < course.minimumWeeks) return course.minimumWeeks;
  return current;
}

/** A warning when the entered weeks break the course's rule. */
export function weeksWarning(course: LibraryCourse | undefined, weeks: number): string {
  if (!course || !Number.isFinite(weeks) || weeks < 1) return '';
  if (course.fixedWeeks && weeks !== course.fixedWeeks) return `这门课固定 ${course.fixedWeeks} 周`;
  if (course.allowedWeeks?.length && !course.allowedWeeks.includes(weeks)) return `这门课只能选 ${course.allowedWeeks.join('、')} 周`;
  if (course.minimumWeeks && weeks < course.minimumWeeks) return `这门课最少 ${course.minimumWeeks} 周`;
  return '';
}

// ---------- dates (yyyy-MM-dd strings, local time) ----------

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function parse(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || '');
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

function format(date: Date): string {
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The Monday the course starts: a Saturday or Sunday arrival starts the next Monday (same rule as the server's BalanceDeadline). */
export function courseMonday(value: string): string {
  const date = parse(value);
  if (!date) return '';
  const day = date.getDay();
  const shift = day === 6 ? 2 : day === 0 ? 1 : -((day + 6) % 7);
  date.setDate(date.getDate() + shift);
  return format(date);
}

/** The Saturday of the last week: leave school (and check out) on the last Saturday. */
export function planEndDate(start: string, weeks: number): string {
  const monday = parse(courseMonday(start));
  if (!monday || !Number.isFinite(weeks) || weeks < 1) return '';
  monday.setDate(monday.getDate() + weeks * 7 - 2);
  return format(monday);
}

/** 2027年1月10日 周日 */
export function chineseDate(value: string): string {
  const date = parse(value);
  return date ? `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAYS[date.getDay()]}` : '';
}

export function isSunday(value: string): boolean {
  return parse(value)?.getDay() === 0;
}

/** 1月10日 周日: the input shows the full date, the hint adds the weekday in Chinese. */
export function shortChineseDate(value: string): string {
  const date = parse(value);
  return date ? `${date.getMonth() + 1}月${date.getDate()}日 ${WEEKDAYS[date.getDay()]}` : '';
}
