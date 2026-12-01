import type { StudentApplicationDTO } from '../../../interfaces/student-application.dto';

/**
 * The employee to-do list (user decision 2026-11-30). Pure functions over the student records the employee can see; the balance rule
 * mirrors XiaoJuanSchoolPayment.Server/Services/BalanceDeadline.cs and must change together with it.
 */

const OVERSEAS_MARKERS = [
  '英国', '爱尔兰', '新加坡', '加拿大', '美国', '澳大利亚', '新西兰', '马耳他',
  'burlington', 'st giles', 'atc', 'emerald', 'canadian education', 'singapore', 'dublin', 'london',
];
const INACTIVE_STATUSES = ['已取消', '保留'];
const AT_SCHOOL_STATUSES = ['已入学', '已完成'];

/** Parses yyyy-MM-dd (or an ISO date-time) as a local calendar date. */
export function parseDay(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** The Monday of the entry week; a Saturday or Sunday entry counts from the following Monday. */
export function courseMonday(start: Date): Date {
  const day = start.getDay();
  if (day === 6) return addDays(start, 2);
  if (day === 0) return addDays(start, 1);
  return addDays(start, -(day - 1));
}

/** CIA and every school outside the Philippines: 4 weeks; other Philippine schools: 3 weeks. */
export function leadWeeks(schoolName: string | undefined): number {
  const name = schoolName ?? '';
  if (name.startsWith('CIA') || name.includes(' CIA')) return 4;
  const lower = name.toLowerCase();
  return OVERSEAS_MARKERS.some((marker) => lower.includes(marker)) ? 4 : 3;
}

export function reminderWeek(start: Date, schoolName: string | undefined): { monday: Date; friday: Date } {
  const monday = addDays(courseMonday(start), -7 * leadWeeks(schoolName));
  return { monday, friday: addDays(monday, 4) };
}

export interface BalanceTodo {
  application: StudentApplicationDTO;
  deadline: string;
  daysLeft: number;
  overdue: boolean;
  /** Unpaid amounts per currency, e.g. 1,030 美元. */
  remaining: { currencyCode: string; amount: number }[];
}

/** Records whose balance week has started (or passed) and that still owe money, most urgent first. */
export function balanceTodos(applications: StudentApplicationDTO[], today: Date): BalanceTodo[] {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const result: BalanceTodo[] = [];
  for (const application of applications) {
    if (!application.startDate || INACTIVE_STATUSES.includes(application.status) || AT_SCHOOL_STATUSES.includes(application.status)) continue;
    const remaining = (application.feeSummaries ?? [])
      .filter((summary) => summary.remaining > 0)
      .map((summary) => ({ currencyCode: summary.currencyCode, amount: summary.remaining }));
    if (!remaining.length) continue;
    const { monday, friday } = reminderWeek(parseDay(application.startDate), application.schoolName);
    if (day < monday) continue;
    const daysLeft = Math.round((friday.getTime() - day.getTime()) / 86_400_000);
    result.push({ application, deadline: formatDay(friday), daysLeft, overdue: daysLeft < 0, remaining });
  }
  return result.sort((a, b) => a.daysLeft - b.daysLeft);
}

export interface DepartureTodo {
  application: StudentApplicationDTO;
  daysLeft: number;
  missingDocuments: string[];
  unpaid: boolean;
}

/** Courses that start within 14 days while documents or fees are still outstanding. */
export function departureTodos(applications: StudentApplicationDTO[], today: Date): DepartureTodo[] {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const result: DepartureTodo[] = [];
  for (const application of applications) {
    if (!application.startDate || INACTIVE_STATUSES.includes(application.status) || AT_SCHOOL_STATUSES.includes(application.status)) continue;
    const daysLeft = Math.round((parseDay(application.startDate).getTime() - day.getTime()) / 86_400_000);
    if (daysLeft < 1 || daysLeft > 14) continue;
    const missingDocuments = [...new Set((application.requestedDocuments ?? [])
      .filter((request) => request.uploadStatus === '未上传' || request.uploadStatus === '需重新上传')
      .map((request) => request.documentType))];
    const unpaid = (application.feeSummaries ?? []).some((summary) => summary.remaining > 0);
    if (missingDocuments.length || unpaid) result.push({ application, daysLeft, missingDocuments, unpaid });
  }
  return result.sort((a, b) => a.daysLeft - b.daysLeft);
}

/** Payments of these records that 管理 returned for correction. */
export function returnedPayments(applications: StudentApplicationDTO[]) {
  return applications.flatMap((application) => application.payments
    .filter((payment) => payment.reviewStatus === 'Returned')
    .map((payment) => ({ application, payment })));
}

/** Drafts that were never submitted for review (a 顾问's work is not visible to the student until 管理 publishes it). */
export function unsubmittedDrafts(applications: StudentApplicationDTO[]): StudentApplicationDTO[] {
  return applications.filter((application) => application.reviewStatus === 'Draft' && !INACTIVE_STATUSES.includes(application.status));
}

export interface HoldTodo {
  application: StudentApplicationDTO;
  /** Empty when the 保留 has no expiry date yet. */
  holdUntil?: string;
  daysLeft?: number;
}

/**
 * 保留 orders that need a call (user decision 2026-12-01): the deposit is kept at most one year, so a hold ending within 30 days, one
 * already past its date, or one without an expiry date comes up here.
 */
export function holdTodos(applications: StudentApplicationDTO[], today: Date): HoldTodo[] {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const result: HoldTodo[] = [];
  for (const application of applications) {
    if (application.status !== '保留') continue;
    const holdUntil = application.order?.holdUntil?.slice(0, 10);
    if (!holdUntil) {
      result.push({ application });
      continue;
    }
    const daysLeft = Math.round((parseDay(holdUntil).getTime() - day.getTime()) / 86_400_000);
    if (daysLeft <= 30) result.push({ application, holdUntil, daysLeft });
  }
  return result.sort((a, b) => (a.daysLeft ?? -Infinity) - (b.daysLeft ?? -Infinity));
}
