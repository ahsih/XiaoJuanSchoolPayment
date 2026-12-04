using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// One in-app reminder for one employee (user request 2026-12-04: "顾问提交了审核，我这边收到提醒；我审核通过后顾问那边有提醒").
  /// A reminder that asks for work (审核, 确认收款, 付学校款 …) carries a <see cref="TopicKey"/>; once anybody handles that work every
  /// open reminder with the key is marked handled, so nobody acts on a stale one.
  /// </summary>
  public class EmployeeNotification
  {
    public Guid Id { get; set; }

    [MaxLength(450)]
    public required string RecipientUserId { get; set; }

    /// <summary>review, money, student, order, staff or website: the filter chips and the icon.</summary>
    [MaxLength(20)]
    public required string Category { get; set; }

    [MaxLength(60)]
    public required string Kind { get; set; }

    [MaxLength(200)]
    public required string Title { get; set; }

    [MaxLength(1000)]
    public string? Body { get; set; }

    /// <summary>The admin page that opens the work, for example /admin/student-applications?applicationId=…&amp;open=sync.</summary>
    [MaxLength(500)]
    public string? Link { get; set; }

    [MaxLength(200)]
    public string? TopicKey { get; set; }

    [MaxLength(256)]
    public string? ActorName { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime? ReadAt { get; set; }

    /// <summary>When the work this reminder asked for was done (by this employee or another one), and by whom.</summary>
    public DateTime? ResolvedAt { get; set; }

    [MaxLength(256)]
    public string? ResolvedByName { get; set; }
  }
}
