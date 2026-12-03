import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { EmployeeType, StaffPermissionUserDTO } from '../../../interfaces/staff-permission.dto';
import { StaffPermissionService } from '../../../services/staff-permission.service';
import { AuthService } from '../../../services/auth.service';

interface RoleInfo { label: string; icon: string; tone: string; short: string; summary: string; studentsTitle: string; studentsText: string }

/** The three employee types (user decision 2026-11-30). 管理 is also finance. */
const ROLE_INFO: Record<EmployeeType, RoleInfo> = {
  Consultant: {
    label: '顾问', icon: 'support_agent', tone: 'consultant', short: '只看自己负责的学生，提交审核',
    summary: '编辑全部学校页面；学生、订单、收款和提成只看自己负责的；修改提交管理审核。',
    studentsTitle: '自己负责的学生', studentsText: '学生、订单、收款和提成只看自己负责的；还没关联顾问的老档案暂时所有员工都能看到',
  },
  Assistant: {
    label: '助理顾问', icon: 'person_pin', tone: 'assistant', short: '只看自己参与的学生，提交审核',
    summary: '和顾问一样编辑学校页面；学生、订单和提成只看自己参与的；提成按助理规则计算。',
    studentsTitle: '自己参与的学生', studentsText: '学生、订单、收款和提成只看自己参与的；还没关联顾问的老档案暂时所有员工都能看到',
  },
  Manager: {
    label: '管理', icon: 'verified_user', tone: 'manager', short: '看全部，发布、审核和财务',
    summary: '可以直接发布和审核；看全部学生和订单；确认收款、付学校款、工资等财务工作也由管理负责。',
    studentsTitle: '全部学生和订单', studentsText: '可以查看和处理所有学生、订单和收款',
  },
};

@Component({
  selector: 'app-admin-staff-permissions',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterLink],
  templateUrl: './admin-staff-permissions.component.html',
  styleUrl: './admin-staff-permissions.component.css',
})
export class AdminStaffPermissionsComponent implements OnInit {
  staff: StaffPermissionUserDTO[] = [];
  selected?: StaffPermissionUserDTO;
  activeType: EmployeeType = 'Consultant';
  readonly types: EmployeeType[] = ['Consultant', 'Assistant', 'Manager'];
  readonly roleInfo = ROLE_INFO;
  isLoading = true;
  isSaving = false;
  message = '';
  messageKind: 'success' | 'error' | '' = '';

  /** Only the owner opens money rights (user decision 2026-12-03); 管理 sees them read-only. */
  readonly isOwner = inject(AuthService).getRoles().some(role => role.toLowerCase() === 'admin');

  constructor(private readonly permissions: StaffPermissionService) {}

  /** Opens or closes one money right of the selected employee. */
  setMoneyRight(key: 'canConfirmReceipts' | 'canPaySchools' | 'canConfirmRefunds', value: boolean): void {
    const user = this.selected;
    if (!user || !this.isOwner || this.isSaving) return;
    const rights = {
      canConfirmReceipts: !!user.canConfirmReceipts,
      canPaySchools: !!user.canPaySchools,
      canConfirmRefunds: !!user.canConfirmRefunds,
      [key]: value,
    };
    this.isSaving = true;
    this.message = '';
    this.permissions.setMoneyRights(user.userId, rights)
      .pipe(finalize(() => this.isSaving = false))
      .subscribe({
        next: updated => {
          const index = this.staff.findIndex(item => item.userId === user.userId);
          if (index >= 0) this.staff[index] = updated;
          this.selected = updated;
          this.messageKind = 'success';
          this.message = `已保存 ${user.name} 的收付款确认权限，对方刷新页面后生效。`;
        },
        error: error => {
          this.messageKind = 'error';
          this.message = typeof error?.error === 'string' ? error.error : '权限保存失败，请稍后重试。';
        },
      });
  }

  ngOnInit(): void { this.load(); }

  countOf(type: EmployeeType): number {
    return this.staff.filter(user => user.employeeType === type).length;
  }

  get visibleStaff(): StaffPermissionUserDTO[] {
    return this.staff.filter(user => user.employeeType === this.activeType);
  }

  selectType(type: EmployeeType): void {
    this.activeType = type;
    this.selected = this.visibleStaff[0];
    this.message = '';
  }

  select(user: StaffPermissionUserDTO): void {
    this.selected = user;
    this.message = '';
  }

  changeEmployeeType(employeeType: EmployeeType): void {
    if (!this.selected || this.selected.employeeType === employeeType || this.isSaving) return;
    const roleName = ROLE_INFO[employeeType].label;
    const warning = employeeType === 'Manager'
      ? '管理可以直接发布、审核，并能看到全部学生、订单和财务。确定要设为管理吗？'
      : `改为${roleName}后，该员工不能发布，只能提交审核，学生和订单只看${employeeType === 'Assistant' ? '自己参与' : '自己负责'}的。确定继续吗？`;
    if (!window.confirm(warning)) return;

    this.isSaving = true;
    this.message = '';
    const userId = this.selected.userId;
    this.permissions.updateEmployeeType(userId, employeeType)
      .pipe(finalize(() => this.isSaving = false))
      .subscribe({
        next: updated => {
          const index = this.staff.findIndex(user => user.userId === userId);
          if (index >= 0) this.staff[index] = updated;
          this.selected = updated;
          this.activeType = employeeType;
          this.messageKind = 'success';
          this.message = `已将 ${updated.name || updated.account} 设为${roleName}，下次登录时按新权限生效。`;
        },
        error: error => {
          this.messageKind = 'error';
          this.message = typeof error?.error === 'string' ? error.error : '员工类型保存失败，请稍后重试。';
        },
      });
  }

  toggleActive(): void {
    if (!this.selected || this.isSaving) return;
    const user = this.selected;
    const name = user.name || user.account;
    const activate = !user.active;
    const warning = activate
      ? `确定恢复 ${name} 的账号吗？恢复后可以重新登录。`
      : `确定停用 ${name} 的账号吗？停用后会立即退出登录、不能再登录；已录入的学生和记录都会保留。`;
    if (!window.confirm(warning)) return;

    this.isSaving = true;
    this.message = '';
    this.permissions.setActive(user.userId, activate)
      .pipe(finalize(() => this.isSaving = false))
      .subscribe({
        next: updated => {
          const index = this.staff.findIndex(item => item.userId === user.userId);
          if (index >= 0) this.staff[index] = updated;
          this.selected = updated;
          this.messageKind = 'success';
          this.message = activate ? `已恢复 ${name} 的账号。` : `已停用 ${name} 的账号，对方已被退出登录。`;
        },
        error: error => {
          this.messageKind = 'error';
          this.message = typeof error?.error === 'string' ? error.error : '账号状态保存失败，请稍后重试。';
        },
      });
  }

  private load(): void {
    this.permissions.getAll().pipe(finalize(() => this.isLoading = false)).subscribe({
      next: staff => {
        this.staff = staff;
        this.activeType = this.types.find(type => this.countOf(type) > 0) ?? 'Consultant';
        this.selected = this.visibleStaff[0];
      },
      error: () => {
        this.messageKind = 'error';
        this.message = '员工列表加载失败。';
      },
    });
  }
}
