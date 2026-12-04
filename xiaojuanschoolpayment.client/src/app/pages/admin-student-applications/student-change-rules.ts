// 改期／保留／取消: the same rules as StudentApplicationsController.RecordChange (and the mini program's staff-api.ts
// previewChange), used to show the consultant what will happen before they confirm. The server decides; this only
// previews. Pure (no Angular, no DOM). `status` is the status the order shows (EffectiveStatus).
import { StudentApplicationChangeType } from '../../../interfaces/student-application.dto';

/** 思达启航 registration-deposit rule: asked at least 4 weeks before the start, the deposit moves or is kept. */
export const MIN_DAYS_BEFORE_START_FOR_DEPOSIT = 28;

export interface StudentChangeInput {
  changeType: StudentApplicationChangeType;
  status: string;
  /** yyyy-MM-dd */
  originalStart?: string;
  /** yyyy-MM-dd */
  requestedOn: string;
  /** yyyy-MM-dd, reschedule only */
  newStart?: string;
  /** yyyy-MM-dd, set while the application is on hold */
  retainedUntil?: string;
  /** yyyy-MM-dd */
  today: string;
  canApproveSpecial: boolean;
}

export interface StudentChangePreview {
  daysBeforeStart?: number;
  needsSpecialApproval: boolean;
  lines: string[];
  /** Why the consultant cannot confirm it; empty when they can. */
  blocked: string;
}

export function dayDifference(later: string, earlier: string): number {
  return Math.round((Date.parse(`${later}T00:00:00Z`) - Date.parse(`${earlier}T00:00:00Z`)) / 86_400_000);
}

/** One year from the original start, minus one day (as C# AddYears(1).AddDays(-1); 29 Feb becomes 28 Feb). */
export function depositRetainedUntil(originalStart: string): string {
  const [year, month, day] = originalStart.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year + 1, month, 0)).getUTCDate();
  const date = new Date(Date.UTC(year + 1, month - 1, Math.min(day, lastDay)));
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function previewStudentChange(input: StudentChangeInput): StudentChangePreview {
  const { changeType, status, originalStart, requestedOn, newStart } = input;
  // A status that rules the change out says only that, without deposit lines that would contradict it.
  const statusBlock = status === '已取消' ? '这份订单已经取消，不能再改期、保留或取消。'
    : status === '已完成' ? '这份订单已经结课，不能再改期、保留或取消。'
    : status === '已入学' && changeType !== 'Cancel' ? '学生已经入学，不能在这里改期或保留。'
    : changeType === 'Hold' && status === '保留' ? '这份订单已经是保留状态。'
    : '';
  if (statusBlock) return { needsSpecialApproval: false, lines: [], blocked: statusBlock };
  const lines: string[] = [];
  let blocked = '';
  if (!requestedOn) blocked = '请填写学生提出的日期。';
  else if (requestedOn > input.today) blocked = '学生提出的日期不能晚于今天。';

  const daysBeforeStart = originalStart && requestedOn ? dayDifference(originalStart, requestedOn) : undefined;
  const resumingHold = changeType === 'Reschedule' && status === '保留';
  const needsSpecialApproval = changeType !== 'Cancel' && !resumingHold &&
    daysBeforeStart !== undefined && daysBeforeStart < MIN_DAYS_BEFORE_START_FOR_DEPOSIT;

  if (originalStart && daysBeforeStart !== undefined && changeType !== 'Cancel' && !resumingHold) {
    lines.push(`原定 ${originalStart} 入学，学生提出时离入学 ${Math.max(daysBeforeStart, 0)} 天（${needsSpecialApproval ? '不足4周' : '满4周'}）。`);
  }

  if (changeType === 'Reschedule') {
    if (!originalStart) blocked ||= '这份订单还没有入学日期，请在编辑订单里填写课程和住宿日期。';
    else if (!newStart) blocked ||= '请填写新的入学日期。';
    else if (newStart === originalStart) blocked ||= '新的入学日期和原来的一样。';
    else if (newStart <= input.today) blocked ||= '新的入学日期须晚于今天。';
    if (originalStart && newStart && newStart !== originalStart) {
      const shift = dayDifference(newStart, originalStart);
      lines.push(`所有课程和住宿日期一起${shift > 0 ? '推后' : '提前'} ${Math.abs(shift)} 天，周数不变。`);
    }
    if (resumingHold) {
      lines.push('从保留恢复，状态回到保留前的办理进度。');
      if (input.retainedUntil && newStart && newStart > input.retainedUntil) {
        lines.push(`新日期晚于定金保留期（至 ${input.retainedUntil}），报名定金不退。`);
      } else if (input.retainedUntil) {
        lines.push(`使用保留的报名定金（保留至 ${input.retainedUntil}）。`);
      }
    } else {
      lines.push(needsSpecialApproval ? '不足4周：按规定报名定金不退也不保留，管理特批才可改期。' : '报名定金转入新入学日期。');
    }
  } else if (changeType === 'Hold') {
    if (!originalStart) blocked ||= '这份订单还没有入学日期，算不出定金保留到哪天；请先在编辑订单里填写原定入学日期。';
    else lines.push(needsSpecialApproval
      ? `不足4周：按规定报名定金不退也不保留；管理特批后保留至 ${depositRetainedUntil(originalStart)}。`
      : `状态改为保留，报名定金保留至 ${depositRetainedUntil(originalStart)}（原定入学日起一年）。`);
  } else {
    lines.push('状态改为已取消，报名定金不退；学校已收的费用按学校规定处理，退多少请写在取消原因里。');
  }

  if (needsSpecialApproval && !input.canApproveSpecial) {
    blocked ||= '不足4周，需要管理特批，请交给管理操作。';
  }
  return { daysBeforeStart, needsSpecialApproval, lines, blocked };
}
