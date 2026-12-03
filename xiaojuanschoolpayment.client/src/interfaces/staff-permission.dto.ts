export type StaffPermissionScope =
  | 'schoolContent'
  | 'pricing'
  | 'quoteImage'
  | 'media'
  | 'students';

export interface StaffSchoolPermissionDTO {
  schoolId: string;
  schoolName: string;
  schoolContent: boolean;
  pricing: boolean;
  quoteImage: boolean;
  media: boolean;
  students: boolean;
}

/** 顾问, 助理顾问 and 管理 (user decision 2026-11-30); Admin is the owner and is not listed here. */
export type EmployeeType = 'Consultant' | 'Assistant' | 'Manager';

export const EMPLOYEE_TYPE_LABELS: Record<EmployeeType | 'Admin', string> = {
  Admin: '老板',
  Manager: '管理',
  Consultant: '顾问',
  Assistant: '助理顾问',
};

/** One employee in the student-record pickers. */
export interface EmployeeDirectoryEntryDTO {
  userId: string;
  name: string;
  employeeType: EmployeeType | 'Admin';
  active: boolean;
}

export interface StaffPermissionUserDTO {
  userId: string;
  name: string;
  account: string;
  employeeType: EmployeeType;
  canPublish: boolean;
  /** False once Admin deactivated the account (the employee has left). */
  active: boolean;
  deactivatedAt?: string;
  deactivatedBy?: string;
  /** Money rights the owner opened to this employee (user decision 2026-12-03). */
  canConfirmReceipts?: boolean;
  canPaySchools?: boolean;
  canConfirmRefunds?: boolean;
  schools: StaffSchoolPermissionDTO[];
}
