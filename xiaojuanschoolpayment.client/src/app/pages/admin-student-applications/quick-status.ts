import type { AskOptions } from '../../components/admin-ask.service';
import type { StudentApplicationDTO } from '../../../interfaces/student-application.dto';

/** 学生状态 or 签证 changed in place from a to-do row (order to-do list and 我的待办). */
export interface QuickStatusChange {
  application: StudentApplicationDTO;
  field: 'status' | 'visaStatus';
  value: string;
  /** Required when the status becomes 已取消 (user request 2026-12-03). */
  cancelReason?: string;
}

/** The box that asks why a student cancels; the same words as the editor's 取消原因 field. */
export function cancelPrompt(studentName: string): AskOptions {
  return {
    title: `把 ${studentName} 的订单改成“已取消”`,
    message: '请写清取消原因和退款处理。订单会从提醒里去掉，之后还能在订单里改回来。',
    okText: '改成已取消',
    danger: true,
    input: {
      label: '取消原因和退款处理',
      placeholder: '例如：签证被拒，学校退学费 800 美元；或：学生个人原因，定金不退',
      required: true,
      multiline: true,
    },
  };
}
