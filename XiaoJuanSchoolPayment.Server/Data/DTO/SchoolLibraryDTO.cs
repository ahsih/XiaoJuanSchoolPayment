using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  /// <summary>The library list for employees, with what the signed-in employee may do.</summary>
  public class SchoolLibraryListDTO
  {
    public bool CanReview { get; set; }
    public bool CanDelete { get; set; }
    /// <summary>老板, 管理 and 主顾问 see, upload and change 仅管理 files; 助理顾问 never see them.</summary>
    public bool CanSeeLeads { get; set; }
    public int PendingCount { get; set; }
    public IList<SchoolLibraryDocumentDTO> Documents { get; set; } = new List<SchoolLibraryDocumentDTO>();
  }

  public class SchoolLibraryDocumentDTO
  {
    public Guid Id { get; set; }
    public Guid SchoolId { get; set; }
    public string SchoolName { get; set; } = "";
    public string? Campus { get; set; }
    public string Category { get; set; } = "";
    public string Title { get; set; } = "";
    public string AppliesTo { get; set; } = "";
    /// <summary>Student (学生可见), Internal (仅内部) or Leads (仅管理).</summary>
    public string Visibility { get; set; } = "";
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    /// <summary>The approved version students see; null until the first version is approved.</summary>
    public SchoolLibraryVersionDTO? Current { get; set; }
    /// <summary>A newer upload waiting for review, if any.</summary>
    public SchoolLibraryVersionDTO? Pending { get; set; }
    /// <summary>The newest version, when it was returned and nothing newer is waiting.</summary>
    public SchoolLibraryVersionDTO? Returned { get; set; }
    public int VersionCount { get; set; }
    /// <summary>Orders that currently show this file to their student (合同已签 or added by hand).</summary>
    public int StudentCount { get; set; }
    /// <summary>Orders this employee can see whose student was not told about this file yet (通知学生, user decision 2026-12-04).</summary>
    public int NoticeWaiting { get; set; }
    /// <summary>
    /// 转发: the /file/&lt;token&gt; page a consultant sends to a student's WeChat. Only for approved 学生可见 files; null for
    /// 仅内部 and 仅管理 files and files with no approved version. The link has no end date (user decision 2026-12-04): it
    /// works until the file is deleted, set to 仅内部 or 仅管理, or left without an approved version.
    /// </summary>
    public string? ForwardPath { get; set; }
    public string? ForwardTitle { get; set; }
  }

  /// <summary>What a /file/&lt;token&gt; page shows: the document's current approved version, with hour-long file links.</summary>
  public class SharedLibraryFileDTO
  {
    public string Title { get; set; } = "";
    public string SchoolName { get; set; } = "";
    public string? Campus { get; set; }
    public string Category { get; set; } = "";
    public string AppliesTo { get; set; } = "";
    public string FileName { get; set; } = "";
    public string ContentType { get; set; } = "";
    public long SizeBytes { get; set; }
    public DateTime UpdatedAt { get; set; }
    public string ViewUrl { get; set; } = "";
    public string DownloadUrl { get; set; } = "";
  }

  public class SchoolLibraryVersionDTO
  {
    public Guid Id { get; set; }
    public int VersionNumber { get; set; }
    public string OriginalFileName { get; set; } = "";
    public string ContentType { get; set; } = "";
    public long SizeBytes { get; set; }
    public string? Note { get; set; }
    public string ReviewStatus { get; set; } = "";
    public string? UploadedByName { get; set; }
    public DateTime UploadedAt { get; set; }
    public string? ReviewedByName { get; set; }
    public DateTime? ReviewedAt { get; set; }
    public string? ReturnReason { get; set; }
    /// <summary>Short-lived same-origin link that opens the file in the browser.</summary>
    public string ViewUrl { get; set; } = "";
    public string DownloadUrl { get; set; } = "";
    public bool CanReview { get; set; }
    public bool CanWithdraw { get; set; }
  }

  public class SchoolLibraryUploadDTO
  {
    public Guid SchoolId { get; set; }
    [MaxLength(100)]
    public string? Campus { get; set; }
    [MaxLength(20)]
    public string? Category { get; set; }
    [MaxLength(200)]
    public string? Title { get; set; }
    [MaxLength(100)]
    public string? AppliesTo { get; set; }
    [MaxLength(20)]
    public string? Visibility { get; set; }
    [MaxLength(300)]
    public string? Note { get; set; }
    public IFormFile? File { get; set; }
  }

  public class SchoolLibraryVersionUploadDTO
  {
    [MaxLength(300)]
    public string? Note { get; set; }
    public IFormFile? File { get; set; }
  }

  public class SchoolLibraryUpdateDTO
  {
    [MaxLength(100)]
    public string? Campus { get; set; }
    [MaxLength(20)]
    public string? Category { get; set; }
    [MaxLength(200)]
    public string? Title { get; set; }
    [MaxLength(100)]
    public string? AppliesTo { get; set; }
    [MaxLength(20)]
    public string? Visibility { get; set; }
  }

  public class SchoolLibraryReasonDTO
  {
    [MaxLength(300)]
    public string? Reason { get; set; }
  }

  /// <summary>The library's line on 我的待办.</summary>
  public class SchoolLibraryTodoDTO
  {
    public bool CanReview { get; set; }
    /// <summary>Waiting versions this employee may review.</summary>
    public int ToReview { get; set; }
    /// <summary>This employee's uploads that were returned and not replaced yet.</summary>
    public int MyReturned { get; set; }
    /// <summary>Files whose update this employee's students were not told about yet.</summary>
    public int ToNotify { get; set; }
  }

  /// <summary>通知学生 for one library file: who waits, and how the system can reach each of them.</summary>
  public class LibraryNoticeDTO
  {
    public Guid DocumentId { get; set; }
    /// <summary>The line the students will read, for example 学校资料有更新：2027 假期表（假期表，适用 2027）.</summary>
    public required string Line { get; set; }
    public List<LibraryNoticeRecipientDTO> Recipients { get; set; } = [];
    /// <summary>Waiting orders of other consultants' students, which this employee does not see.</summary>
    public int OthersWaiting { get; set; }
  }

  public class LibraryNoticeRecipientDTO
  {
    public Guid ApplicationId { get; set; }
    public string? OrderNumber { get; set; }
    public required string StudentName { get; set; }
    public string? ConsultantName { get; set; }
    public DateTime? StartDate { get; set; }
    public bool CanEmail { get; set; }
    public bool CanWeChat { get; set; }
  }

  public class LibraryNoticeSendDTO
  {
    public List<Guid> ApplicationIds { get; set; } = [];
    public bool Email { get; set; }
    public bool WeChat { get; set; }
  }

  public class LibraryNoticeResultDTO
  {
    public int Sent { get; set; }
    public int Skipped { get; set; }
    /// <summary>Per student: a change of channel (no WeChat reminders, so email instead).</summary>
    public List<string> Notes { get; set; } = [];
    /// <summary>Students the system could not reach (no email and no WeChat), to be told by the consultant.</summary>
    public List<string> Failed { get; set; } = [];
  }

  /// <summary>One library file on a student's account, as the student (and the order's 学校资料 panel) sees it.</summary>
  public class StudentLibraryFileDTO
  {
    public Guid DocumentId { get; set; }
    public Guid VersionId { get; set; }
    public string SchoolName { get; set; } = "";
    public string? Campus { get; set; }
    public string Category { get; set; } = "";
    public string Title { get; set; } = "";
    public string AppliesTo { get; set; } = "";
    public string FileName { get; set; } = "";
    public long SizeBytes { get; set; }
    public DateTime UpdatedAt { get; set; }
    /// <summary>auto (合同已签, school and campus) or manual (added by hand).</summary>
    public string Source { get; set; } = "";
    /// <summary>Path of the authenticated download, for the mini program (wx.downloadFile with the JWT).</summary>
    public string DownloadPath { get; set; } = "";
    /// <summary>Short-lived link that opens the file in a browser, for the website.</summary>
    public string ViewUrl { get; set; } = "";
  }

  /// <summary>The student's 学校资料, one group per order (school and campus).</summary>
  public class StudentLibraryGroupDTO
  {
    public Guid ApplicationId { get; set; }
    public string SchoolName { get; set; } = "";
    public string? Campus { get; set; }
    public DateTime? StartDate { get; set; }
    public IList<StudentLibraryFileDTO> Files { get; set; } = new List<StudentLibraryFileDTO>();
  }

  /// <summary>An order's 学校资料 panel for employees: the 合同已签 state and what the student sees.</summary>
  public class ApplicationLibraryDTO
  {
    public Guid ApplicationId { get; set; }
    public Guid SchoolId { get; set; }
    public string SchoolName { get; set; } = "";
    public string? Campus { get; set; }
    public IList<string> CampusOptions { get; set; } = new List<string>();
    public DateTime? ContractSignedAt { get; set; }
    public string? ContractSignedByName { get; set; }
    public bool StudentLinked { get; set; }
    public bool Cancelled { get; set; }
    public bool HasConfirmedPayment { get; set; }
    public bool CanUndoContract { get; set; }
    /// <summary>Whether the order is open (报名后 or 合同已签, school chosen, not cancelled): only then does the student see the ticked files.</summary>
    public bool Opens { get; set; }
    /// <summary>Files the student sees now.</summary>
    public IList<StudentLibraryFileDTO> Files { get; set; } = new List<StudentLibraryFileDTO>();
    /// <summary>
    /// The checklist (user decision 2026-12-05): every approved 可给学生 file of the order's school and campus, plus files of other
    /// campuses or schools this order has ticked, each with whether the student gets it.
    /// </summary>
    public IList<LibraryChoiceDTO> Choices { get; set; } = new List<LibraryChoiceDTO>();
  }

  public class LibraryChoiceDTO : StudentLibraryFileDTO
  {
    /// <summary>Ticked: the student sees it once the order is open.</summary>
    public bool Shown { get; set; }
    /// <summary>One of the defaults for this order (规章制度, 新生手册, 假期表 of its school and campus).</summary>
    public bool IsDefault { get; set; }
    /// <summary>Who ticked or unticked it; empty while the order follows the default.</summary>
    public string? ChosenByName { get; set; }
    public DateTime? ChosenAt { get; set; }
  }

  public class ContractSignedDTO
  {
    [MaxLength(100)]
    public string? Campus { get; set; }
  }

  public class LibraryGrantDTO
  {
    public Guid DocumentId { get; set; }
  }

  /// <summary>Ticks or unticks one file for one order.</summary>
  public class LibraryChoiceRequestDTO
  {
    public bool Show { get; set; }
  }
}
