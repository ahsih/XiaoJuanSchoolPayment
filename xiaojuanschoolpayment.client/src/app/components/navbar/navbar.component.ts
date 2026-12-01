import { Component, ElementRef, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { mainNavigation, NavigationItem } from '../../config/navigation.config';
import {
  buildNavigationSearchIndex,
  NavigationSearchEntry,
  searchNavigation,
} from '../../config/navigation-search';

@Component({
  selector: 'app-navbar',
  standalone: false,
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css',
})
export class NavbarComponent {
  private readonly thirdLevelPreviewLimit = 8;
  private readonly expandedThirdLevelGroups = new Set<string>();
  private readonly searchIndex = buildNavigationSearchIndex(mainNavigation);


  mobileMenuOpen = false;
  megaMenuSuppressed = false;
  /** Top-level item unfolded in the phone menu; phones show one at a time. */
  openMobileItemId: string | null = null;
  searchOpen = false;
  searchQuery = '';
  searchResults: NavigationSearchEntry[] = [];
  activeResultIndex = 0;
  readonly searchSuggestions = ['CIA', '宿务', '碧瑶', '斯巴达', '雅思', '爱尔兰硕士'];
  readonly navItems = mainNavigation;

  constructor(
    private readonly router: Router,
    private readonly host: ElementRef<HTMLElement>
  ) {}

  toggleMobileMenu(): void {
    this.mobileMenuOpen = !this.mobileMenuOpen;
    this.searchOpen = false;
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen = false;
  }

  closeMenus(): void {
    this.mobileMenuOpen = false;
    this.megaMenuSuppressed = true;
    this.openMobileItemId = null;
    this.expandedThirdLevelGroups.clear();
    this.closeSearch();

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  allowMegaMenu(): void {
    this.megaMenuSuppressed = false;
  }

  toggleMobileItem(item: NavigationItem): void {
    this.openMobileItemId = this.openMobileItemId === item.id ? null : item.id;
  }

  isMobileItemOpen(item: NavigationItem): boolean {
    return this.openMobileItemId === item.id;
  }

  // ---- search ----

  toggleSearch(): void {
    if (this.searchOpen) {
      this.closeSearch();
      return;
    }

    this.searchOpen = true;
    this.mobileMenuOpen = false;
    setTimeout(() => {
      const panelInput = this.host.nativeElement.querySelector<HTMLInputElement>('.search-panel input');
      // Below 1181px the dropdown panel is hidden by CSS; search in the opened menu instead.
      if (panelInput && panelInput.offsetParent !== null) {
        panelInput.focus();
        return;
      }
      this.searchOpen = false;
      this.openMenuSearch();
    });
  }

  /** Phones and tablets: open the menu with the cursor in its search box. */
  openMenuSearch(): void {
    this.mobileMenuOpen = true;
    this.openMobileItemId = null;
    setTimeout(() =>
      this.host.nativeElement.querySelector<HTMLInputElement>('.mobile-search input')?.focus()
    );
  }

  closeSearch(): void {
    this.searchOpen = false;
    this.searchQuery = '';
    this.searchResults = [];
    this.activeResultIndex = 0;
  }

  onSearchInput(value: string): void {
    this.searchQuery = value;
    this.searchResults = searchNavigation(this.searchIndex, value);
    this.activeResultIndex = 0;
  }

  useSuggestion(value: string, input: HTMLInputElement): void {
    this.onSearchInput(value);
    input.focus();
  }

  onSearchKeydown(event: KeyboardEvent): void {
    const count = this.searchResults.length;

    if (event.key === 'ArrowDown' && count) {
      event.preventDefault();
      this.activeResultIndex = (this.activeResultIndex + 1) % count;
    } else if (event.key === 'ArrowUp' && count) {
      event.preventDefault();
      this.activeResultIndex = (this.activeResultIndex - 1 + count) % count;
    } else if (event.key === 'Enter' && count) {
      event.preventDefault();
      this.openSearchResult(this.searchResults[this.activeResultIndex]);
    } else if (event.key === 'Escape') {
      this.closeSearch();
    }
  }

  openSearchResult(entry: NavigationSearchEntry): void {
    this.closeMenus();

    if (entry.external) {
      window.location.href = entry.route;
      return;
    }

    void this.router.navigateByUrl(entry.route);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.searchOpen && !this.host.nativeElement.contains(event.target as Node)) {
      this.closeSearch();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.searchOpen) {
      this.closeSearch();
    }
  }

  trackById(_: number, item: { id: string }): string {
    return item.id;
  }

  // ---- Philippines menu ----

  isPhilippinesMenu(item: NavigationItem): boolean {
    return item.id === 'philippines-study';
  }

  getPhilippinesQuickLinks(item: NavigationItem): NavigationItem[] {
    const children = item.children ?? [];
    const order = ['philippines-cost', 'price-compare', 'philippines-offers', 'why-philippines'];

    return order
      .map(id => children.find(child => child.id === id))
      .filter((link): link is NavigationItem => Boolean(link));
  }

  getPhilippinesQuickLinkIcon(item: NavigationItem): string {
    const icons: Record<string, string> = {
      'why-philippines': 'travel_explore',
      'philippines-cost': 'payments',
      'price-compare': 'compare_arrows',
      'philippines-offers': 'local_offer',
    };

    return icons[item.id] ?? 'arrow_forward';
  }

  getPhilippinesAllCitiesRoute(item: NavigationItem): string | undefined {
    return this.findPhilippinesDirectoryLink(item, 'philippines-schools-by-city')?.route;
  }

  getPhilippinesCities(item: NavigationItem): NavigationItem[] {
    const order = ['cebu-study', 'baguio-study', 'clark-study', 'manila-study', 'iloilo-study', 'bohol-study', 'boracay-study', 'bacolod-study'];
    const rank = (city: NavigationItem) => {
      const position = order.indexOf(city.id);
      return position === -1 ? order.length : position;
    };

    return (item.children ?? [])
      .filter(child => child.type === '城市页' && child.id !== 'more-philippines-cities')
      .sort((a, b) => rank(a) - rank(b));
  }

  getMorePhilippinesCities(item: NavigationItem): NavigationItem[] {
    return (
      (item.children ?? []).find(child => child.id === 'more-philippines-cities')
        ?.children ?? []
    );
  }

  /** School finders first, then the recommendation pages, then service and FAQ. */
  getPhilippinesNeedLinks(item: NavigationItem): NavigationItem[] {
    const finders = ['philippines-schools-by-course', 'philippines-schools-by-style', 'philippines-popular-schools']
      .map(id => this.findPhilippinesDirectoryLink(item, id))
      .filter((link): link is NavigationItem => Boolean(link));
    const needs = (item.children ?? []).filter(
      child =>
        child.type === '需求页' ||
        child.type === '项目页' ||
        child.id === 'philippines-service-process' ||
        child.id === 'philippines-faq'
    );

    return [...finders, ...needs];
  }

  getPhilippinesCityLabel(item: NavigationItem): string {
    return item.label.replace(/游学$/, '');
  }

  /** School pages listed under the city in the menu (a quote page is not a school). */
  getPhilippinesCitySchoolCount(item: NavigationItem): number {
    return (item.children ?? []).filter(school => !school.route?.endsWith('/quote')).length;
  }

  getPhilippinesCityIcon(item: NavigationItem): string {
    const icons: Record<string, string> = {
      'cebu-study': 'wb_sunny',
      'baguio-study': 'landscape',
      'clark-study': 'flight_takeoff',
      'manila-study': 'location_city',
      'iloilo-study': 'park',
      'boracay-study': 'beach_access',
      'bacolod-study': 'spa',
      'bohol-study': 'forest',
    };

    return icons[item.id] ?? 'place';
  }

  // ---- standard columns ----

  canCollapseThirdLevel(_parent: NavigationItem, child: NavigationItem): boolean {
    return (child.children?.length ?? 0) > this.thirdLevelPreviewLimit + 2;
  }

  isThirdLevelExpanded(parent: NavigationItem, child: NavigationItem): boolean {
    return this.expandedThirdLevelGroups.has(
      this.getThirdLevelGroupKey(parent, child)
    );
  }

  getVisibleThirdLevelItems(
    parent: NavigationItem,
    child: NavigationItem
  ): NavigationItem[] {
    const thirdLevelItems = child.children ?? [];

    if (
      !this.canCollapseThirdLevel(parent, child) ||
      this.isThirdLevelExpanded(parent, child)
    ) {
      return thirdLevelItems;
    }

    return thirdLevelItems.slice(0, this.thirdLevelPreviewLimit);
  }

  getHiddenThirdLevelCount(parent: NavigationItem, child: NavigationItem): number {
    if (!this.canCollapseThirdLevel(parent, child)) {
      return 0;
    }

    return Math.max((child.children?.length ?? 0) - this.thirdLevelPreviewLimit, 0);
  }

  getThirdLevelMenuId(parent: NavigationItem, child: NavigationItem): string {
    return `mega-subitems-${this.getThirdLevelGroupKey(parent, child)}`;
  }

  toggleThirdLevel(
    parent: NavigationItem,
    child: NavigationItem,
    event: MouseEvent
  ): void {
    event.preventDefault();
    event.stopPropagation();

    const key = this.getThirdLevelGroupKey(parent, child);

    if (this.expandedThirdLevelGroups.has(key)) {
      this.expandedThirdLevelGroups.delete(key);
      return;
    }

    this.expandedThirdLevelGroups.add(key);
  }

  private findPhilippinesDirectoryLink(
    item: NavigationItem,
    id: string
  ): NavigationItem | undefined {
    return (item.children ?? [])
      .find(child => child.id === 'philippines-schools')
      ?.children?.find(child => child.id === id);
  }

  private getThirdLevelGroupKey(
    parent: NavigationItem,
    child: NavigationItem
  ): string {
    return `${parent.id}-${child.id}`;
  }
}
