import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StudentArrivalDTO, StudentServiceService, serviceErrorText } from '../../../services/student-service.service';

/**
 * 到校名单 (user decision 2026-12-02): students arriving in a date range, one block per school, with a copy button that gives the
 * school one English pickup list. Same visibility as the order list.
 */
@Component({
  selector: 'app-admin-arrivals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="ar">
      <h1>到校名单</h1>
      <div class="ar-row">
        <button type="button" *ngFor="let range of ranges" [class.on]="active === range.key" (click)="pick(range.key)">{{ range.label }}</button>
      </div>
      <div class="ar-row">
        <label>从<input type="date" [(ngModel)]="from" (ngModelChange)="active = ''" /></label>
        <label>到<input type="date" [(ngModel)]="to" (ngModelChange)="active = ''" /></label>
        <button type="button" (click)="load()">查看</button>
        <span class="ar-msg" *ngIf="message">{{ message }}</span>
      </div>
      <p *ngIf="!groups.length && !message">这段时间没有学生到校。</p>
      <article class="ar-school" *ngFor="let group of groups">
        <header><h2>{{ group.school }} <small>{{ group.items.length }} 张订单</small></h2><button type="button" (click)="copy(group)">复制接机名单（英文）</button></header>
        <table>
          <thead><tr><th>到校</th><th>学生</th><th>课程 / 住宿</th><th>航班</th><th>顾问</th></tr></thead>
          <tbody>
            <tr *ngFor="let item of group.items">
              <td>{{ item.startDate | date: 'MM-dd' }}</td>
              <td>{{ item.studentName }}<small>{{ item.passportName }}{{ item.people > 1 ? ' 等 ' + item.people + ' 人' : '' }}</small></td>
              <td>{{ item.courseName }}<small>{{ item.accommodationName }}</small></td>
              <td [class.ar-miss]="!item.arrivalFlight">{{ item.arrivalFlight || '未填' }}<small>{{ item.arrivalAt | date: 'MM-dd HH:mm' }}</small></td>
              <td>{{ item.consultantName }}</td>
            </tr>
          </tbody>
        </table>
      </article>
    </section>
  `,
  styles: [`
    .ar { padding: 16px; max-width: 1100px; }
    .ar h1 { margin: 0 0 10px; font-size: 22px; }
    .ar-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 12px; }
    .ar-row input { margin-left: 4px; padding: 5px 8px; border: 1px solid #d0d5dd; border-radius: 6px; }
    .ar button { border: 1px solid #d0d5dd; background: #fff; border-radius: 6px; padding: 5px 10px; cursor: pointer; }
    .ar button.on { background: #1570ef; border-color: #1570ef; color: #fff; }
    .ar-msg { color: #475467; font-size: 13px; }
    .ar-school { border: 1px solid #e4e7ec; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; overflow-x: auto; }
    .ar-school header { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .ar-school h2 { margin: 0; font-size: 16px; }
    .ar-school h2 small { color: #667085; font-weight: 400; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 6px; }
    th, td { text-align: left; padding: 6px; border-bottom: 1px solid #f2f4f7; vertical-align: top; }
    td small { display: block; color: #667085; }
    .ar-miss { color: #b42318; }
  `],
})
export class AdminArrivalsComponent implements OnInit {
  private readonly api = inject(StudentServiceService);
  /** Quick ranges (user request 2026-12-02); weeks run Monday to Sunday, so a week's Sunday arrivals are in it. */
  readonly ranges = [
    { key: 'this-week', label: '本周到校' },
    { key: 'next-week', label: '下周到校' },
    { key: 'this-month', label: '本月到校' },
    { key: 'next-month', label: '下月到校' },
  ];
  active = 'this-week';
  from = '';
  to = '';
  message = '';
  groups: { school: string; items: StudentArrivalDTO[] }[] = [];

  ngOnInit(): void {
    this.pick('this-week');
  }

  pick(key: string): void {
    const today = new Date();
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
    const day = (base: Date, days: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
    const [from, to] =
      key === 'next-week' ? [day(monday, 7), day(monday, 13)]
      : key === 'this-month' ? [new Date(today.getFullYear(), today.getMonth(), 1), new Date(today.getFullYear(), today.getMonth() + 1, 0)]
      : key === 'next-month' ? [new Date(today.getFullYear(), today.getMonth() + 1, 1), new Date(today.getFullYear(), today.getMonth() + 2, 0)]
      : [monday, day(monday, 6)];
    this.active = key;
    this.from = isoDate(from);
    this.to = isoDate(to);
    this.load();
  }

  load(): void {
    this.message = '';
    this.api.arrivals(this.from, this.to).subscribe({
      next: (items) => {
        const map = new Map<string, StudentArrivalDTO[]>();
        for (const item of items) {
          const key = item.campus ? `${item.schoolName} · ${item.campus}` : item.schoolName;
          map.set(key, [...(map.get(key) ?? []), item]);
        }
        this.groups = [...map.entries()].map(([school, list]) => ({ school, items: list }));
      },
      error: (error) => (this.message = serviceErrorText(error, '读取失败')),
    });
  }

  copy(group: { school: string; items: StudentArrivalDTO[] }): void {
    const lines = group.items.map((item) =>
      [
        item.startDate?.slice(0, 10),
        item.passportName || item.studentName,
        item.gender === '男' ? 'M' : item.gender === '女' ? 'F' : '',
        item.people > 1 ? `${item.people} persons` : '',
        item.courseName,
        item.accommodationName,
        item.arrivalFlight ? `${item.arrivalFlight} ${item.arrivalAt?.slice(0, 16).replace('T', ' ') ?? ''}` : 'flight TBC',
      ].filter(Boolean).join(' | '));
    const text = `Sida Qihang students arriving at ${group.school}:\n${lines.join('\n')}`;
    navigator.clipboard?.writeText(text).then(() => (this.message = '已复制'), () => (this.message = '复制失败'));
  }
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
