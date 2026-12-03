// What the two GITC College campus pages (Iloilo and Cebu) share on the shared Philippine school page. Each campus has
// its own content document and quote; a subclass only names its campus.
import { Directive } from '@angular/core';
import { SchoolDTO } from '../../../../interfaces/school.dto';
import type { CiaContentConfig } from '../cia-school/cia-content-config';
import type { CourseFee } from '../cia-school/cia-page-content';
import { PhSchoolPageComponent } from '../school-page/ph-school-page.component';
import type { PhSchoolProfile } from '../school-page/ph-school-profile';
import {
  createDefaultGitcContentConfig,
  type GitcCampus,
  type GitcCourseContent,
  type GitcRoomContent,
} from './gitc-content-config';
import { GitcPageStudent, GitcPlanComparison, GitcQuote } from './gitc-page-quote';
import { GITC_ILOILO_SCHOOL_NAME, gitcListsCurrentPrices, gitcPageProfile } from './gitc-page-profile';

const PROFILES: Partial<Record<GitcCampus, PhSchoolProfile>> = {};
const DEFAULTS: Partial<Record<GitcCampus, CiaContentConfig>> = {};
const defaults = (campus: GitcCampus): CiaContentConfig => DEFAULTS[campus] ??= createDefaultGitcContentConfig(campus);
const formatUsd = (value: number): string => value.toLocaleString('en-US');

@Directive()
export abstract class GitcSchoolPageComponent extends PhSchoolPageComponent<GitcPageStudent> {
  /** No initializer: the base class builds the quote before subclass fields exist. */
  private appliedContent?: CiaContentConfig;

  /** A method, not a field: the base class reads the profile and builds the quote before subclass fields exist. */
  protected abstract campusName(): GitcCampus;

  get gitcCampus(): GitcCampus { return this.campusName(); }
  private get content(): CiaContentConfig { return this.appliedContent ?? defaults(this.campusName()); }
  /** The applied document's courses and rooms with both price lists (the shared mapping keeps only one). */
  get gitcCourses(): readonly GitcCourseContent[] { return this.content.courses as GitcCourseContent[]; }
  get gitcRooms(): readonly GitcRoomContent[] { return this.content.rooms as GitcRoomContent[]; }

  protected override getProfile(): PhSchoolProfile {
    const campus = this.campusName();
    return PROFILES[campus] ??= gitcPageProfile(campus);
  }
  protected override createQuote(): GitcQuote { return new GitcQuote(this); }
  protected override createComparison(): GitcPlanComparison {
    return new GitcPlanComparison(this, () => this.students[0]);
  }

  /** Exact database name only; the Cebu campus has no database record yet. */
  protected override findSchool(schools: SchoolDTO[]): SchoolDTO | undefined {
    return this.campusName() === 'iloilo' ? schools.find(item => item.name === GITC_ILOILO_SCHOOL_NAME) : undefined;
  }

  /** GITC prices come only from the content documents; the database's 2025 starting price is not used. */
  protected override applyPricingData(): void {}

  protected override afterContentApplied(content: CiaContentConfig): void {
    this.appliedContent = content;
    this.roomGroupNotes = this.currentRoomNotes();
  }

  /**
   * The course list and room cards show the price list from 2027-02-15, whose daily classes the list describes. Until
   * 2027-02-14 the opened course and a line under each room group also give the current price (the template's
   * oldListPrice row, labelled 2027/02/14前入学), where it differs.
   */
  override oldListPrice(fee: CourseFee): number | null {
    if (!gitcListsCurrentPrices() || !this.copy.courses.oldPriceLabel) return null;
    const current = this.gitcCourses.find(item => item.id === fee.id)?.tuitionBefore2027;
    return current === undefined || current === fee.tuition2027 ? null : current;
  }

  override roomGroupNotes: Readonly<Record<string, string>> = this.currentRoomNotes();

  private currentRoomNotes(): Record<string, string> {
    if (!gitcListsCurrentPrices()) return {};
    const notes: Record<string, string> = {};
    const rooms = this.gitcRooms.filter(room => room.enabled).slice().sort((a, b) => a.sortOrder - b.sortOrder);
    for (const group of new Set(rooms.map(room => room.group))) {
      const changed = rooms.filter(room => room.group === group && room.feeBefore2027 !== undefined && room.feeBefore2027 !== room.fee);
      if (changed.length) {
        notes[group] = `2027/02/14前入学：${changed.map(room => `${room.label} ${formatUsd(room.feeBefore2027 as number)}`).join('、')} 美元`;
      }
    }
    return notes;
  }
}
