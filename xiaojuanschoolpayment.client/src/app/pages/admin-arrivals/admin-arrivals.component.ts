import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StudentArrivalDTO, StudentServiceService, serviceErrorText } from '../../../services/student-service.service';
import { WALK_IN_NAME } from '../../../interfaces/student-order.dto';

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
      <header class="ar-head">
        <span class="eyebrow">学生与订单</span>
        <h1>到校名单</h1>
        <p>按到校日期看学生，每所学校一块；“复制接机名单”可直接发给学校。</p>
      </header>
      <div class="ar-bar">
        <div class="ar-ranges">
          <button type="button" *ngFor="let range of ranges" [class.on]="active === range.key" (click)="pick(range.key)">{{ range.label }}</button>
        </div>
        <div class="ar-dates">
          <label>从<input type="date" [(ngModel)]="from" (ngModelChange)="active = ''" /></label>
          <label>到<input type="date" [(ngModel)]="to" (ngModelChange)="active = ''" /></label>
          <button type="button" class="ar-go" (click)="load()">查看</button>
        </div>
      </div>
      <p class="ar-msg" *ngIf="message">{{ message }}</p>
      <p class="ar-empty" *ngIf="!groups.length && !message">这段时间没有学生到校。</p>
      <article class="ar-school" *ngFor="let group of groups">
        <header><h2>{{ group.school }} <small>{{ group.items.length }} 张订单</small></h2><button type="button" class="ar-copy" (click)="copy(group)">复制接机名单（英文）</button></header>
        <div class="ar-scroll">
          <table>
            <thead><tr><th>学生</th><th>到校</th><th>课程 / 住宿</th><th>航班</th><th>顾问</th></tr></thead>
            <tbody>
              <tr *ngFor="let item of group.items">
                <td><strong class="who">{{ item.studentName || '未填姓名' }}</strong><small *ngIf="otherName(item) as other">{{ other }}</small><small *ngIf="item.transferFrom">转校：从 {{ item.transferFrom }} 过来</small></td>
                <td class="nowrap">{{ item.startDate | date: 'MM-dd' }}</td>
                <td>{{ item.courseName || '课程待补' }}<small>{{ item.accommodationName }}</small><small *ngIf="item.stayAddress">住 {{ item.stayAddress }}</small></td>
                <td class="nowrap" [class.ar-miss]="!item.arrivalFlight && !item.transferFrom">{{ item.arrivalFlight || (item.transferFrom ? '转校，看接送说明' : '航班未填') }}<small>{{ item.arrivalAt | date: 'MM-dd HH:mm' }}</small></td>
                <td>{{ item.consultantName }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .ar { max-width: 1120px; margin: 0 auto; color: #10233d; }
    .ar-head { margin-bottom: 14px; }
    .eyebrow { color: #b54d1f; font-size: 13px; font-weight: 800; }
    .ar h1 { margin: 5px 0 6px; font-size: 32px; }
    .ar-head p { margin: 0; color: #667085; line-height: 1.6; }
    .ar-bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px 16px; margin-bottom: 14px; }
    .ar-ranges, .ar-dates { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .ar-ranges button { padding: 7px 14px; border: 1px solid #d8e0e4; border-radius: 99px; background: #fff; color: #344b43; font: inherit; font-weight: 700; cursor: pointer; }
    .ar-ranges button.on { border-color: #006b4f; background: #006b4f; color: #fff; }
    .ar-dates label { display: inline-flex; align-items: center; gap: 6px; color: #4b5b66; font-size: 13px; font-weight: 700; }
    .ar-dates input { padding: 7px 10px; border: 1px solid #d8e0e4; border-radius: 9px; font: inherit; color: #10233d; }
    .ar-go, .ar-copy { padding: 7px 14px; border: 1px solid #006b4f; border-radius: 9px; background: #fff; color: #006b4f; font: inherit; font-weight: 700; cursor: pointer; }
    .ar-go { background: #006b4f; color: #fff; }
    .ar-msg { margin: 0 0 12px; color: #4b5b66; font-size: 14px; }
    .ar-empty { margin: 0; padding: 18px; border: 1px dashed #cfdcd6; border-radius: 12px; color: #697782; text-align: center; }
    .ar-school { margin-bottom: 14px; padding: 14px 18px; border: 1px solid #e1e7ea; border-radius: 14px; background: #fff; box-shadow: 0 8px 28px rgba(16, 35, 61, .05); }
    .ar-school header { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .ar-school h2 { margin: 0; font-size: 18px; }
    .ar-school h2 small { margin-left: 4px; color: #697782; font-size: 13px; font-weight: 600; }
    .ar-scroll { overflow-x: auto; }
    table { width: 100%; min-width: 620px; border-collapse: collapse; font-size: 14px; margin-top: 8px; }
    th { padding: 8px 10px; border-bottom: 2px solid #e1e7ea; color: #4b5b66; font-size: 12px; font-weight: 800; text-align: left; white-space: nowrap; }
    td { padding: 9px 10px; border-bottom: 1px solid #eef1f2; vertical-align: top; }
    tbody tr:hover > td { background: #f7fbf9; }
    td.nowrap { white-space: nowrap; }
    td small { display: block; color: #73817c; font-size: 12px; }
    .who { display: block; font-size: 15px; font-weight: 750; }
    .ar-miss { color: #b42318; }
    @media (max-width: 640px) { .ar h1 { font-size: 27px; } .ar-school { padding: 12px; } }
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
  /** The passport name under the student's name only when it says something new, plus the party size (2026-12-04). */
  otherName(item: StudentArrivalDTO): string {
    const passport = (item.passportName ?? '').trim();
    const extra = passport && passport.toLowerCase() !== (item.studentName ?? '').trim().toLowerCase() ? passport : '';
    const people = item.people > 1 ? `等 ${item.people} 人` : '';
    return [extra, people].filter(Boolean).join(' ');
  }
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
        item.accommodationName === WALK_IN_NAME ? `walk-in, no school room${item.stayAddress ? ` (staying at ${item.stayAddress})` : ''}` : item.accommodationName,
        item.arrivalFlight ? `${item.arrivalFlight} ${item.arrivalAt?.slice(0, 16).replace('T', ' ') ?? ''}` : item.transferFrom ? 'transfer from another school' : 'flight TBC',
      ].filter(Boolean).join(' | '));
    const text = `Sida Qihang students arriving at ${group.school}:\n${lines.join('\n')}`;
    navigator.clipboard?.writeText(text).then(() => (this.message = '已复制'), () => (this.message = '复制失败'));
  }
}

function isoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
