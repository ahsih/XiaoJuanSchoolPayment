export interface SchoolContentRevisionSummaryDTO {
  id: string;
  version: number;
  status: 'Draft' | 'PendingReview' | 'Published' | 'Archived';
  changeSummary?: string;
  updatedByName: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface SchoolContentRevisionDTO<TContent> extends SchoolContentRevisionSummaryDTO {
  content: TContent;
}

export interface SchoolContentEditorDTO<TContent> {
  schoolId: string;
  schoolName: string;
  draft?: SchoolContentRevisionDTO<TContent>;
  pendingReview?: SchoolContentRevisionDTO<TContent>;
  published?: SchoolContentRevisionDTO<TContent>;
  history: SchoolContentRevisionSummaryDTO[];
  /** 管理, the owner and 主顾问 publish and return; 助理顾问 only submit (user decision 2026-12-02). */
  canPublish?: boolean;
}

export interface SchoolContentReviewDTO {
  schoolId: string;
  schoolName: string;
  revisionId: string;
  version: number;
  changeSummary?: string;
  updatedByName: string;
  updatedAt: string;
  changedSections: string[];
}
