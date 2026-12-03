import { Component } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { StaffPermissionScope } from '../../../interfaces/staff-permission.dto';
import { StaffPermissionService } from '../../../services/staff-permission.service';

@Component({
  selector: 'app-admin-layout',
  standalone: false,
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css',
})
export class AdminLayoutComponent {
  readonly isAdmin: boolean;
  readonly isPublisher: boolean;
  permissionsLoaded = false;

  constructor(
    private authService: AuthService,
    private staffPermissions: StaffPermissionService,
  ) {
    const roles = this.authService.getRoles().map(role => role.toLowerCase());
    this.isAdmin = roles.includes('admin');
    this.isPublisher = this.isAdmin || roles.includes('manager');
    if (this.isPublisher) {
      this.permissionsLoaded = true;
    } else {
      this.staffPermissions.loadMine().subscribe({
        next: () => this.permissionsLoaded = true,
        error: () => this.permissionsLoaded = true,
      });
    }
  }

  /** 审核与发布: 管理, the owner and 主顾问 (school page changes); 助理顾问 only submit. */
  get canReviewSchools(): boolean {
    return this.isPublisher || (this.permissionsLoaded && this.staffPermissions.isMainConsultant());
  }

  canUse(scope: StaffPermissionScope): boolean {
    return this.isPublisher || (this.permissionsLoaded && this.staffPermissions.hasAny(scope));
  }
  logout() {
    this.authService.logout();
  }
}
