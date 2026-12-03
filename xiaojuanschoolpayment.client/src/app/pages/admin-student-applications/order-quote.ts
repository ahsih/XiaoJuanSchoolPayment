// 系统报价 in the order form (user request 2026-12-02): the order's school, course, room, arrival date and weeks are priced
// with the same calculator the school compare page uses (school-compare/compare-schools.ts), which runs each school's own
// page calculator on its published prices. The consultant checks the 学生报价 against it. Pure: no Angular, DOM or storage.
import type { CompareConditions, CompareCurrency, CompareSchool, CompareSchoolResult, CompareSchoolSource } from '../school-compare/school-compare';

export interface OrderGroupMember {
  courseId: string;
  roomId: string;
  conditions: CompareConditions;
  returning: boolean;
  /** yyyy-MM-dd when the order knows it (student profile or 同行人): a CIEC child's age. */
  birthDate?: string;
}

/**
 * A calculator the order form may drive like the school page's own group quote: every student is priced in one quote, so a
 * school that prices a family together (CIEC) gives the page's amounts; the page's other choices keep its defaults.
 */
export interface OrderQuoteSchool extends CompareSchool {
  /** `error`: what the order still lacks for this student (a CIEC child's birth date); not a school rule. */
  priceGroup?(members: readonly OrderGroupMember[]): Array<{ result: CompareSchoolResult; error?: string }>;
}

/** A compare-page source, or an order-only one; `alsoFor` names other database schools it may price (WALES New Clark). */
export type OrderQuoteSource = Omit<CompareSchoolSource, 'school'> & { school: OrderQuoteSchool; alsoFor?: readonly string[] };

export interface OrderQuotePlan {
  participantKey: string;
  name: string;
  startDate: string;
  weeks: number;
}

export interface OrderQuotePerson {
  key: string;
  name: string;
  minor: boolean;
  birthDate?: string;
}

export interface OrderQuoteLine {
  key: string;
  person: string;
  result?: CompareSchoolResult;
  /** The amount for this student: the school total, less the registration fee for a returning student. */
  total?: number;
  error?: string;
}

export interface OrderQuote {
  currency: CompareCurrency;
  lines: OrderQuoteLine[];
  /** Sum of every student's total, as the school page's group quote adds them; null while any student cannot be priced. */
  total: number | null;
  /** Fees paid at the school on arrival (local currency); never part of the quote. */
  localTotal: number;
  localCurrency: CompareCurrency;
}

/** Course and room names compare without spaces, case and full-width brackets. */
export function quoteNameKey(name: string): string {
  return name.replace(/[（(]/g, '(').replace(/[）)]/g, ')').replace(/\s+/g, '').toLowerCase();
}

export function orderQuote(
  school: OrderQuoteSchool,
  people: readonly OrderQuotePerson[],
  courses: readonly OrderQuotePlan[],
  rooms: readonly OrderQuotePlan[],
  options: { registrationDate: string; returning: boolean },
): OrderQuote {
  const lines = school.priceGroup
    ? priceGroup(school, people, courses, rooms, options)
    : people.map((person) => priceOne(school, person, courses, rooms, options));
  const total = lines.every((line) => line.total != null) ? round(lines.reduce((sum, line) => sum + (line.total ?? 0), 0)) : null;
  const localTotal = round(lines.reduce((sum, line) => sum + (line.result?.localTotal ?? 0), 0));
  return { currency: school.schoolCurrency, lines, total, localTotal, localCurrency: school.localCurrency };
}

const onWebsite = '请在学校网页的报价器算好，再直接填写学生报价';
/** A student who could be priced while another of the same group cannot (the school prices the group together). */
export const WAIT_FOR_GROUP = '等其他同行人能算价后一起算。';

/** Every student in one quote, as the school page's group quote does; nothing is priced until every student can be. */
function priceGroup(
  school: OrderQuoteSchool,
  people: readonly OrderQuotePerson[],
  allCourses: readonly OrderQuotePlan[],
  allRooms: readonly OrderQuotePlan[],
  options: { registrationDate: string; returning: boolean },
): OrderQuoteLine[] {
  const prepared = people.map((person) => ({ person, plan: prepareOne(school, person, allCourses, allRooms, options) }));
  if (prepared.some(({ plan }) => 'error' in plan)) {
    return prepared.map(({ person, plan }) => ({
      key: person.key,
      person: person.name,
      error: 'error' in plan ? plan.error : WAIT_FOR_GROUP,
    }));
  }
  let priced: Array<{ result: CompareSchoolResult; error?: string }>;
  try {
    priced = school.priceGroup!(prepared.map(({ person, plan }) => {
      const ready = plan as Prepared;
      return {
        courseId: ready.courseId,
        roomId: ready.roomId,
        conditions: ready.conditions,
        returning: options.returning,
        birthDate: person.birthDate,
      };
    }));
  } catch {
    return people.map((person) => ({ key: person.key, person: person.name, error: `系统计算出错。请截图发给管理，并先${onWebsite}。` }));
  }
  const missing = priced.some((item) => item.error);
  return prepared.map(({ person }, index) => {
    const { result, error } = priced[index];
    if (error) return { key: person.key, person: person.name, error };
    if (missing) return { key: person.key, person: person.name, error: WAIT_FOR_GROUP };
    if (result.error) return { key: person.key, person: person.name, result, error: `学校的报价规则：${result.error}` };
    // The school's own student already left out the registration fee of a returning student (or applied its own rule).
    return { key: person.key, person: person.name, result, total: round(result.schoolTotal) };
  });
}

interface Prepared {
  courseId: string;
  roomId: string;
  conditions: CompareConditions;
}

function priceOne(
  school: CompareSchool,
  person: OrderQuotePerson,
  allCourses: readonly OrderQuotePlan[],
  allRooms: readonly OrderQuotePlan[],
  options: { registrationDate: string; returning: boolean },
): OrderQuoteLine {
  const plan = prepareOne(school, person, allCourses, allRooms, options);
  if ('error' in plan) return { key: person.key, person: person.name, error: plan.error };
  let result: CompareSchoolResult;
  try {
    result = school.createPlan(plan.courseId, plan.roomId).result(plan.conditions);
  } catch {
    return { key: person.key, person: person.name, error: `系统计算出错。请截图发给管理，并先${onWebsite}。` };
  }
  if (result.error) return { key: person.key, person: person.name, result, error: `学校的报价规则：${result.error}` };
  const total = round(result.schoolTotal - (options.returning ? result.registration : 0));
  return { key: person.key, person: person.name, result, total };
}

/** One course and one room with the same dates, both listed by the calculator; otherwise why it cannot be priced. */
function prepareOne(
  school: CompareSchool,
  person: OrderQuotePerson,
  allCourses: readonly OrderQuotePlan[],
  allRooms: readonly OrderQuotePlan[],
  options: { registrationDate: string },
): Prepared | { error: string } {
  const fail = (error: string) => ({ error });
  const courses = allCourses.filter((plan) => plan.participantKey === person.key && plan.name.trim());
  const rooms = allRooms.filter((plan) => plan.participantKey === person.key && plan.name.trim());
  if (!courses.length) return fail('还没选课程。');
  if (!rooms.length) return fail(`还没选住宿。系统按“课程 + 住宿”算价，不住学校宿舍的方案算不了，${onWebsite}。`);
  if (courses.length > 1) {
    return fail(`有 ${courses.length} 段课程（${courses.map((plan) => `${plan.name} ${plan.weeks} 周`).join('、')}）。系统一次只算一段课程，${onWebsite}。`);
  }
  if (rooms.length > 1) {
    return fail(`有 ${rooms.length} 段住宿（${rooms.map((plan) => `${plan.name} ${plan.weeks} 周`).join('、')}）。系统一次只算一段住宿，${onWebsite}。`);
  }
  const [course, room] = [courses[0], rooms[0]];
  if (!course.startDate || !(course.weeks > 0)) return fail('请填课程的到校日期和周数。');
  if (course.startDate !== room.startDate || course.weeks !== room.weeks) {
    return fail(`课程 ${course.startDate || '未填日期'} 起 ${course.weeks} 周，住宿 ${room.startDate || '未填日期'} 起 ${room.weeks} 周，日期或周数不一样。` +
      `系统只算课程和住宿同一段时间的方案；如果确实不一样，${onWebsite}。`);
  }
  const courseOption = school.courses.find((item) => quoteNameKey(item.name) === quoteNameKey(course.name));
  if (!courseOption) return fail(`课程“${course.name}”不在报价器里（旧名称，或报价器不含的课程）。请从列表重新选择；报价器不含的课程${onWebsite}。`);
  const roomOption = school.rooms.find((item) => quoteNameKey(item.name) === quoteNameKey(room.name));
  if (!roomOption) return fail(`住宿“${room.name}”不在报价器里（旧名称，或报价器不含的房型）。请从列表重新选择；报价器不含的房型${onWebsite}。`);
  return {
    courseId: courseOption.id,
    roomId: roomOption.id,
    conditions: {
      weeks: course.weeks,
      startDate: course.startDate,
      ageGroup: person.minor ? 'minor' : 'adult',
      visaType: course.weeks > 4 ? 'tourist59' : 'tourist30',
      registrationDate: options.registrationDate,
    },
  };
}

/**
 * The calculators that price an order's school. A calculator names the database school it reads (`pricingSchoolName`), but
 * several campuses share one database school (BECI, JIC, QQ, Winning, English Fella, GITC, WALES), and some database names
 * are spelled differently (CPILS, TARGET, SMEAG Capital). Every campus of the school is returned; the order's course then
 * picks the campus. A merely similar name (HELP Longlong, API BECI City) counts only when exactly one campus fits the order's
 * campus or the name itself; a similar name in another city is another school (WE Academy Iloilo is not Clark's).
 */
export function matchQuoteSources<T extends { pricingSchoolName: string; alsoFor?: readonly string[]; school: CompareSchool }>(
  sources: readonly T[],
  schoolName: string,
  campusHint: string,
): T[] {
  const core = schoolCore(schoolName);
  const city = schoolCity(schoolName);
  const sameCity = (source: T) => !city || !source.school.city || schoolCity(source.school.city) === city;
  const exact = sources.filter((source) => source.pricingSchoolName === schoolName || !!source.alsoFor?.includes(schoolName));
  if (exact.length) return exact;
  const equal = sources.filter((source) => sameCity(source)
    && [source.pricingSchoolName, source.school.name].some((name) => schoolCore(name) === core));
  if (equal.length) return equal;
  if (core.length < 4) return [];
  const similar = sources.filter((source) => sameCity(source) && [source.pricingSchoolName, source.school.name].some((name) => {
    const other = schoolCore(name);
    const [short, long] = other.length <= core.length ? [other, core] : [core, other];
    return short.length >= 4 && long.includes(short);
  }));
  const hint = campusKey(`${campusHint} ${schoolName}`);
  const distinct = campusParts(similar.map((source) => source.school.tag));
  const fits = similar.filter((_, index) => !!distinct[index] && distinct.length > 1 && hint.includes(distinct[index]));
  return fits.length === 1 ? fits : [];
}

const CITY_NAMES: ReadonlyArray<[string, string]> = [
  ['宿务', '宿务'], ['碧瑶', '碧瑶'], ['克拉克', '克拉克'], ['怡朗', '怡朗'], ['伊洛伊洛', '怡朗'], ['马尼拉', '马尼拉'],
  ['薄荷岛', '薄荷岛'], ['巴科洛德', '巴科洛德'], ['长滩岛', '长滩岛'], ['苏比克', '苏比克'], ['杜马盖地', '杜马盖地'], ['达沃', '达沃'],
];

function schoolCity(name: string): string {
  return CITY_NAMES.find(([word]) => name.includes(word))?.[1] ?? '';
}

/** A school name without country, city, spaces, punctuation and words like 语言学校 or Campus. */
function schoolCore(name: string): string {
  let text = name.toLowerCase().replace(/\s+/g, '').replace(/^菲律宾/, '');
  const city = CITY_NAMES.find(([word]) => text.startsWith(word));
  if (city) text = text.slice(city[0].length);
  return text.replace(/语言学校|语言中心|学校|校区|campus/g, '').replace(/[（）()·.,'’&-]/g, '');
}

function campusKey(text: string): string {
  return text.toLowerCase().replace(/[\s（）()·.,'’&-]/g, '');
}

/** What tells campuses of one school apart: each tag without the start all of them share ("BECI EOP" → "eop"). */
function campusParts(tags: readonly string[]): string[] {
  const keys = tags.map(campusKey);
  if (keys.length < 2) return keys;
  let shared = 0;
  while (keys.every((key) => key.length > shared && key[shared] === keys[0][shared])) shared++;
  return keys.map((key) => key.slice(shared));
}

/** A school with several campuses lists each campus's courses as “课程（校区）”; the course picks the campus. */
export function campusCourseName(name: string, campus: string): string {
  return `${name}（${campus}）`;
}

/**
 * The order priced with the calculators of the school's campuses: each student by the campus of their course (a school with
 * one calculator lists plain course names). Students of one campus are priced together, as that page's group quote does.
 */
export function orderQuoteCampuses(
  campuses: ReadonlyArray<{ label: string; school: OrderQuoteSchool }>,
  people: readonly OrderQuotePerson[],
  courses: readonly OrderQuotePlan[],
  rooms: readonly OrderQuotePlan[],
  options: { registrationDate: string; returning: boolean },
): OrderQuote {
  if (campuses.length === 1) return orderQuote(campuses[0].school, people, courses, rooms, options);
  const campusOf = (person: OrderQuotePerson): number => {
    const course = courses.find((plan) => plan.participantKey === person.key && plan.name.trim());
    return course ? campuses.findIndex(({ label }) => course.name.trim().endsWith(`（${label}）`)) : -1;
  };
  const byPerson = new Map<string, OrderQuoteLine>();
  campuses.forEach(({ label, school }, index) => {
    const members = people.filter((person) => campusOf(person) === index);
    if (!members.length) return;
    const suffix = `（${label}）`;
    const own = courses.map((plan) => plan.name.trim().endsWith(suffix) ? { ...plan, name: plan.name.trim().slice(0, -suffix.length) } : plan);
    for (const line of orderQuote(school, members, own, rooms, options).lines) byPerson.set(line.key, line);
  });
  // A student without a course, or with a course no campus lists, gets the reason from the first campus's checks.
  const unplaced = people.filter((person) => campusOf(person) < 0);
  if (unplaced.length) {
    for (const line of orderQuote(campuses[0].school, unplaced, courses, rooms, options).lines) byPerson.set(line.key, line);
  }
  const lines = people.map((person) => byPerson.get(person.key)!);
  const total = lines.every((line) => line.total != null) ? round(lines.reduce((sum, line) => sum + (line.total ?? 0), 0)) : null;
  const localTotal = round(lines.reduce((sum, line) => sum + (line.result?.localTotal ?? 0), 0));
  const school = campuses[0].school;
  return { currency: school.schoolCurrency, lines, total, localTotal, localCurrency: school.localCurrency };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
