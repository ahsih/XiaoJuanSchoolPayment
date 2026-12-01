import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

/** A standard company receiving account (user decision 2026-11-30); payments pick one by name. */
export interface ReceivingAccountDTO {
  id?: string;
  name: string;
  note?: string;
  active: boolean;
  sortOrder: number;
}

@Injectable({ providedIn: 'root' })
export class ReceivingAccountService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/finance/receiving-accounts';

  list(): Observable<ReceivingAccountDTO[]> {
    return this.http.get<ReceivingAccountDTO[]>(this.apiUrl, { headers: this.authHeaders() });
  }

  create(account: Pick<ReceivingAccountDTO, 'name' | 'note'>): Observable<ReceivingAccountDTO> {
    return this.http.post<ReceivingAccountDTO>(this.apiUrl, { ...account, active: true, sortOrder: 0 }, { headers: this.authHeaders() });
  }

  update(account: ReceivingAccountDTO): Observable<ReceivingAccountDTO> {
    return this.http.put<ReceivingAccountDTO>(`${this.apiUrl}/${account.id}`, account, { headers: this.authHeaders() });
  }

  private authHeaders(): HttpHeaders {
    const token = typeof localStorage === 'undefined' ? null : localStorage.getItem('token');
    return new HttpHeaders(token ? { Authorization: `Bearer ${token}` } : {});
  }
}
