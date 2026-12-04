import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { forwardUntil, sharedFileKind, SharedLibraryFileDTO } from '../../../services/school-library.service';
import { AdminSchoolLibraryComponent } from '../admin-school-library/admin-school-library.component';
import { LibraryFileShareComponent } from './library-file-share.component';

/** 转发 of school-library files (docs/agents/school-library.md): the admin button and the /file/ page. */

const route = (params: Record<string, string>, query: Record<string, string> = {}) => ({
  provide: ActivatedRoute,
  useValue: { snapshot: { paramMap: convertToParamMap(params), queryParamMap: convertToParamMap(query) } },
});

const version = (id: string) => ({
  id,
  versionNumber: 1,
  originalFileName: `${id}.pdf`,
  contentType: 'application/pdf',
  sizeBytes: 1000,
  reviewStatus: 'Approved',
  uploadedByName: '顾问',
  uploadedAt: '2026-12-04T01:00:00Z',
  reviewedByName: '管理',
  reviewedAt: '2026-12-04T02:00:00Z',
  viewUrl: `/school-library/f/${id}?p=v`,
  downloadUrl: `/school-library/f/${id}?p=v&dl=1`,
  canReview: false,
  canWithdraw: false,
});

const doc = (id: string, extra: Record<string, unknown>) => ({
  id,
  schoolId: 'talk',
  schoolName: 'TALK',
  category: '假期表',
  title: '2027年假期表',
  appliesTo: '2027年',
  createdAt: '2026-12-04T01:00:00Z',
  versionCount: 1,
  studentCount: 0,
  ...extra,
});

describe('library file 转发 helpers', () => {
  it('says until when a link works', () => {
    expect(forwardUntil('2026-12-11T04:00:00Z')).toMatch(/^12月1[01]日前有效$/);
    expect(forwardUntil(null)).toBe('7 天内有效');
  });

  it('shows PDFs as pages, images inline and Office files through a button', () => {
    expect(sharedFileKind('application/pdf')).toBe('pdf');
    expect(sharedFileKind('image/webp')).toBe('image');
    expect(sharedFileKind('application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toBe('other');
  });
});

describe('AdminSchoolLibraryComponent 转发', () => {
  let fixture: ComponentFixture<AdminSchoolLibraryComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminSchoolLibraryComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), route({})],
    }).compileComponents();
    fixture = TestBed.createComponent(AdminSchoolLibraryComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.match(request => request.url.includes('/school') && !request.url.startsWith('/school-library')).forEach(request => request.flush([]));
    http.expectOne('/school-library').flush({
      canReview: true,
      canDelete: true,
      canSeeInternal: true,
      pendingCount: 1,
      documents: [
        doc('student', {
          visibility: 'Student',
          current: version('v1'),
          forwardPath: '/file/abc',
          forwardTitle: 'TALK 2027年假期表',
          forwardExpiresAt: '2026-12-11T04:00:00Z',
        }),
        doc('internal', { visibility: 'Internal', title: '佣金政策', current: version('v2'), forwardPath: null }),
        doc('pending', { visibility: 'Student', title: '新生手册', pending: { ...version('v3'), reviewStatus: 'PendingReview' } }),
      ],
    });
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('offers 转发 only on the approved 学生可见 file', () => {
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button.forward');
    expect(buttons.length).toBe(1);
    expect(buttons[0].closest('li')?.textContent).toContain('2027年假期表');
  });

  it('copies the title and link on a computer and says how long it works', async () => {
    const copied: string[] = [];
    spyOn(navigator.clipboard, 'writeText').and.callFake(async (text: string) => {
      copied.push(text);
    });
    ((fixture.nativeElement as HTMLElement).querySelector('button.forward') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(copied).toEqual([`TALK 2027年假期表\n${window.location.origin}/file/abc`]);
    const note = (fixture.nativeElement as HTMLElement).querySelector('.forward-note');
    expect(note?.textContent).toContain('已复制');
    expect(note?.textContent).toContain('前有效');
  });
});

describe('LibraryFileShareComponent', () => {
  let fixture: ComponentFixture<LibraryFileShareComponent>;
  let http: HttpTestingController;

  const create = (token: string) => {
    TestBed.configureTestingModule({
      imports: [LibraryFileShareComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), route({ token })],
    });
    fixture = TestBed.createComponent(LibraryFileShareComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  };

  const shared: SharedLibraryFileDTO = {
    title: 'TALK 2027年假期表',
    schoolName: 'TALK',
    campus: null,
    category: '假期表',
    appliesTo: '2027年',
    fileName: 'holidays.png',
    contentType: 'image/png',
    sizeBytes: 2048,
    updatedAt: '2026-12-04T02:00:00Z',
    viewUrl: '/school-library/f/v1?e=1&p=s&s=x',
    downloadUrl: '/school-library/f/v1?e=1&p=s&s=x&dl=1',
    expiresAt: '2026-12-11T04:00:00Z',
  };

  afterEach(() => http.verify());

  it('shows the file with its school, its own buttons and no sign-in', () => {
    create('tok');
    const request = http.expectOne('/school-library/share/tok');
    expect(request.request.headers.has('Authorization')).toBeFalse();
    request.flush(shared);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('h1')?.textContent).toBe('TALK 2027年假期表');
    expect(page.querySelector('img.file-share-image')?.getAttribute('src')).toBe(shared.viewUrl);
    expect(page.querySelector('a[href$="dl=1"]')).not.toBeNull();
    expect(page.textContent).toContain('前有效');
    expect(document.title).toContain('TALK 2027年假期表');
  });

  it('tells the student to ask the consultant when the link no longer works', () => {
    create('old');
    http.expectOne('/school-library/share/old').flush('链接已过期或不完整，请向顾问重新索取。', { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.textContent).toContain('请向顾问重新索取');
    expect(page.querySelector('h1')).toBeNull();
  });
});
