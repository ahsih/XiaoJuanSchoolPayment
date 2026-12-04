import { Component, OnDestroy } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter, interval } from 'rxjs';
import { AdminReviewQueueService } from '../../../services/admin-review-queue.service';
import { AuthService } from '../../../services/auth.service';
import { StaffPermissionScope } from '../../../interfaces/staff-permission.dto';
import { StaffPermissionService } from '../../../services/staff-permission.service';

@Component({
  selector: 'app-admin-layout',
  standalone: false,
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.css',
})
export class AdminLayoutComponent implements OnDestroy {
  readonly isAdmin: boolean;
  readonly isPublisher: boolean;
  permissionsLoaded = false;
  /** The number on 审核与发布 (user request 2026-12-03): everything waiting there for this employee. */
  reviewCount = 0;
  /** The sticky sidebar is its own stacking layer; while the 提醒 panel is open it goes above the page so the panel is not covered. */
  noticeOpen = false;
  private readonly subscriptions = new Subscription();

  constructor(
    private authService: AuthService,
    private staffPermissions: StaffPermissionService,
    private reviewQueue: AdminReviewQueueService,
    router: Router,
  ) {
    // Renew the sign-in while the admin area stays open (2026-12-04): now, on every page change and every 3 minutes.
    this.authService.renewSessionIfDue();
    const roles = this.authService.getRoles().map(role => role.toLowerCase());
    this.isAdmin = roles.includes('admin');
    this.isPublisher = this.isAdmin || roles.includes('manager');
    if (this.isPublisher) {
      this.permissionsLoaded = true;
      this.refreshReviews(true);
    } else {
      this.staffPermissions.loadMine().subscribe({
        next: () => { this.permissionsLoaded = true; this.refreshReviews(true); },
        error: () => this.permissionsLoaded = true,
      });
    }
    this.subscriptions.add(this.reviewQueue.count$.subscribe((count) => (this.reviewCount = count)));
    // After a review elsewhere (order window, school workspace) the number follows on the next page change, and every 3 minutes.
    this.subscriptions.add(router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.authService.renewSessionIfDue();
      this.refreshReviews();
    }));
    this.subscriptions.add(interval(180_000).subscribe(() => {
      this.authService.renewSessionIfDue();
      this.refreshReviews(true);
    }));
  }

  private refreshReviews(force = false): void {
    if (this.canReviewSchools) this.reviewQueue.refresh(force);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  /**
   * 审核与发布: 管理, the owner and 主顾问 (school page changes); 助理顾问 only submit. The same people see 在校佣金 (2026-12-04);
   * 助理顾问 never see school money.
   */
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
