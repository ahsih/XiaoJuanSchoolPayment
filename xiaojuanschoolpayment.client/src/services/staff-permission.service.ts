import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { SetMoneyRightsDTO } from '../interfaces/money.dto';
import {
  EmployeeDirectoryEntryDTO,
  EmployeeType,
  StaffPermissionScope,
  StaffPermissionUserDTO,
  StaffSchoolPermissionDTO,
} from '../interfaces/staff-permission.dto';

@Injectable({ providedIn: 'root' })
export class StaffPermissionService {
  private readonly apiUrl = '/staff-permissions';
  private readonly mineSubject = new BehaviorSubject<StaffPermissionUserDTO | null>(null);
  readonly mine$ = this.mineSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  getAll(): Observable<StaffPermissionUserDTO[]> {
    return this.http.get<StaffPermissionUserDTO[]>(this.apiUrl, { headers: this.authHeaders() });
  }

  loadMine(): Observable<StaffPermissionUserDTO> {
    return this.http.get<StaffPermissionUserDTO>(`${this.apiUrl}/me`, { headers: this.authHeaders() })
      .pipe(tap(value => this.mineSubject.next(value)));
  }

  update(userId: string, schools: StaffSchoolPermissionDTO[]): Observable<StaffPermissionUserDTO> {
    return this.http.put<StaffPermissionUserDTO>(
      `${this.apiUrl}/${userId}`,
      { schools },
      { headers: this.authHeaders() },
    );
  }

  updateEmployeeType(
    userId: string,
    employeeType: EmployeeType,
  ): Observable<StaffPermissionUserDTO> {
    return this.http.put<StaffPermissionUserDTO>(
      `${this.apiUrl}/${userId}/employee-type`,
      { employeeType },
      { headers: this.authHeaders() },
    );
  }

  /** Deactivate (false) or restore (true) an employee; Admin only. */
  /** Only the owner opens money rights (user decision 2026-12-03). */
  setMoneyRights(userId: string, rights: SetMoneyRightsDTO): Observable<StaffPermissionUserDTO> {
    return this.http.put<StaffPermissionUserDTO>(`${this.apiUrl}/${userId}/money-rights`, rights, { headers: this.authHeaders() });
  }

  setActive(userId: string, active: boolean): Observable<StaffPermissionUserDTO> {
    return this.http.put<StaffPermissionUserDTO>(`${this.apiUrl}/${userId}/active`, { active }, { headers: this.authHeaders() });
  }

  /** Every employee account, for the 负责顾问 / 助理顾问 pickers in student records. */
  getDirectory(): Observable<EmployeeDirectoryEntryDTO[]> {
    return this.http.get<EmployeeDirectoryEntryDTO[]>(`${this.apiUrl}/directory`, { headers: this.authHeaders() });
  }

  /** 主顾问: a 顾问 who is not 助理顾问. With 管理 and the owner they review and publish school page changes. */
  isMainConsultant(): boolean {
    return this.mineSubject.value?.employeeType === 'Consultant';
  }

  hasAny(scope: StaffPermissionScope): boolean {
    return this.mineSubject.value?.schools.some(school => school[scope]) ?? false;
  }

  private authHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}
