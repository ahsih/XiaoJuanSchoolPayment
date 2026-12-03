// One school's own quote calculator on the comparison page (多人): the same student form as the school page's 多人报价
// (学生情况 with the school's own choices, then each student's course and room rows), bound to that school's quote
// class, so every school rule applies exactly as on its page. The comparison table reads the same quote.
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { SchoolQuotePlanComponent } from '../../components/school-quote-plan.component';
import type { PhPageStudent } from '../philippines/school-page/ph-school-profile';
import type { PhSchoolQuote } from '../philippines/school-page/ph-school-quote';

@Component({
  selector: 'app-compare-school-calculator',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, SchoolQuotePlanComponent],
  changeDetection: ChangeDetectionStrategy.Default,
  template: `
    <article class="calc-student" *ngFor="let student of quote.activeStudents; let i = index">
      <h4><span>学生{{ i + 1 }}</span><small>学校费用小计 <b>{{ format(student.quoteUsd) }} 美元</b></small></h4>
      <div class="calc-fields">
        <label *ngIf="student.selectedRegistrationDate !== undefined"><span>报名注册日</span><input type="date" [(ngModel)]="student.selectedRegistrationDate" /></label>
        <label *ngIf="!student.hideAgeGroup"><span>抵达时年龄段</span><select [(ngModel)]="student.selectedAgeGroup"><option value="adult">18岁及以上</option><option value="minor">未满18岁</option></select></label>
        <label><span>签证类型</span><select [(ngModel)]="student.visaType"><option *ngFor="let option of student.visaOptions" [ngValue]="option.value">{{ option.label }}</option></select></label>
        <label *ngIf="!student.hideReturning"><span>新学员／老学员</span><select [(ngModel)]="student.returningStudent"><option [ngValue]="false">新学员</option><option [ngValue]="true">老学员返校（免注册费）</option></select></label>
        <ng-container *ngFor="let choice of student.extraChoices ?? []">
          <label *ngIf="choice.visible"><span>{{ choice.label }}</span><select [(ngModel)]="choice.value"><option *ngFor="let option of choice.options" [ngValue]="option.value">{{ option.label }}</option></select></label>
        </ng-container>
      </div>
      <p class="calc-note" *ngIf="student.selectedAgeGroup === 'minor' && !student.hideAgeGroup"><mat-icon>info</mat-icon>{{ student.minorNote }}</p>
      <ng-container *ngFor="let choice of student.extraChoices ?? []"><p class="calc-note" *ngIf="choice.visible && choice.note"><mat-icon>info</mat-icon>{{ choice.note }}</p></ng-container>
      <app-school-quote-plan [plan]="student.quotePlan" [singleStay]="true" (optionChange)="student.planOptionChanged?.()"></app-school-quote-plan>
      <p class="calc-alert" role="alert" *ngIf="student.courseLengthError">{{ student.courseLengthError }}</p>
    </article>
    <p class="calc-alert" role="alert" *ngIf="quote.quoteError">{{ quote.quoteError }}</p>
    <div class="calc-total"><span>学校费用合计（{{ quote.activeStudents.length }}人）</span><strong>{{ quote.quoteUsdText }}</strong></div>
  `,
  styles: [`
    :host { display: grid; gap: 12px; min-width: 0; }
    .calc-student { display: grid; gap: 8px; min-width: 0; padding-top: 10px; border-top: 1px dashed #dce7e1; }
    h4 { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px; margin: 0; color: #06422e; font-size: 15px; }
    h4 small { color: #64748b; font-size: 12.5px; font-weight: 400; }
    h4 b { color: #14233e; }
    .calc-fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px 10px; }
    .calc-fields label { display: flex; flex-direction: column; gap: 4px; min-width: 0; color: #06422e; font-size: 12.5px; font-weight: 700; }
    .calc-fields select, .calc-fields input {
      width: 100%; min-width: 0; min-height: 38px; box-sizing: border-box; padding: 6px 10px; border: 1px solid #c9dbd2; border-radius: 8px;
      background: #ffffff; color: #14233e; font: inherit; font-size: 13.5px; font-weight: 600;
    }
    .calc-note { display: flex; gap: 6px; margin: 0; color: #64748b; font-size: 12px; line-height: 1.5; }
    .calc-note mat-icon { flex: none; width: 16px; height: 16px; font-size: 16px; }
    app-school-quote-plan ::ng-deep .plan-list { margin: 4px 0 0; }
    .calc-alert { margin: 0; padding: 8px 10px; border-radius: 8px; background: #fff6f0; color: #9a3412; font-size: 12.5px; }
    .calc-total { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px; padding: 10px 12px; border-radius: 10px; background: #f1f7f4; color: #06422e; font-size: 13.5px; font-weight: 700; }
    .calc-total strong { color: #c2410c; font-size: 17px; }
  `],
})
export class CompareSchoolCalculatorComponent {
  /** The school's own quote in 多人 mode (PhComparePlan.groupQuote). */
  @Input({ required: true }) quote!: PhSchoolQuote<PhPageStudent>;

  format(value: number): string {
    return value.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(value) ? 0 : 1, maximumFractionDigits: 2 });
  }
}
