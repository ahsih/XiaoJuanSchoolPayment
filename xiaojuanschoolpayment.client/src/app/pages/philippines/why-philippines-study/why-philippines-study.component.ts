import { Component, ElementRef, ViewChild, computed, signal } from '@angular/core';
import { SIDA_PHILIPPINES_CONSULTANTS, consultantsInTodaysOrder } from '../../../components/sida-consultants';
import { mainNavigation } from '../../../config/navigation.config';
import {
  WHY_PH_GOALS,
  WHY_PH_GOAL_LINKS,
  WHY_PH_HERO,
  WHY_PH_REASONS,
  WHY_PH_TOOLS,
  WHY_PH_WHY_INTRO,
  buildCityDirectory,
  filterCityDirectory,
  heroLead,
  heroWall,
} from './why-philippines-page-content';

@Component({
  selector: 'app-why-philippines-study',
  standalone: false,
  templateUrl: './why-philippines-study.component.html',
  styleUrl: './why-philippines-study.component.css',
})
export class WhyPhilippinesStudyComponent {
  readonly hero = WHY_PH_HERO;
  readonly goals = WHY_PH_GOALS;
  readonly goalLinks = WHY_PH_GOAL_LINKS;
  readonly reasons = WHY_PH_REASONS;
  readonly whyIntro = WHY_PH_WHY_INTRO;
  readonly tools = WHY_PH_TOOLS;

  readonly cities = buildCityDirectory(mainNavigation.find((item) => item.id === 'philippines-study'));
  readonly schoolCount = this.cities.reduce((sum, city) => sum + city.schools.length, 0);
  readonly heroLead = heroLead(this.cities.length, this.schoolCount);
  readonly heroWall = heroWall(this.cities);

  /** Every consultant in today's order, as on the city pages (user decision 2026-11-21). */
  readonly consultants = consultantsInTodaysOrder(SIDA_PHILIPPINES_CONSULTANTS, (consultant) => consultant.name);

  readonly activeCity = signal(this.cities[0]?.key ?? '');
  /** Cities whose 展开全部 tile was pressed. */
  readonly expandedCities = signal<ReadonlySet<string>>(new Set());

  readonly query = signal('');
  readonly shownCities = computed(() => filterCityDirectory(this.cities, this.query()));
  readonly shownCount = computed(() => this.shownCities().reduce((sum, city) => sum + city.schools.length, 0));

  /** Marks where the city tabs and search start, so a switch or a search never opens above the screen. */
  @ViewChild('directoryTop') private directoryTop?: ElementRef<HTMLElement>;

  selectCity(key: string): void {
    this.activeCity.set(key);
    this.keepDirectoryInView();
  }

  isExpanded(key: string): boolean {
    return this.expandedCities().has(key);
  }

  setExpanded(key: string, expanded: boolean): void {
    const next = new Set(this.expandedCities());
    if (expanded) {
      next.add(key);
    } else {
      next.delete(key);
      this.keepDirectoryInView();
    }
    this.expandedCities.set(next);
  }

  setQuery(value: string): void {
    this.query.set(value);
    this.keepDirectoryInView();
  }

  /** Runs only from clicks and typing, never during the prerendered first render. */
  private keepDirectoryInView(): void {
    const top = this.directoryTop?.nativeElement;
    if (top && top.getBoundingClientRect().top < 68) {
      top.scrollIntoView({ block: 'start' });
    }
  }
}
