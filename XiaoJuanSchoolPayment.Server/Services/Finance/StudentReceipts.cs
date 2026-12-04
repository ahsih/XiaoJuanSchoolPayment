using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// Student receipts (学生收款): the ledger row a confirmed receipt writes, shared by the confirm button and the automatic
  /// confirmation of money the finance spreadsheet already lists as received (user decision 2026-12-04).
  /// </summary>
  public static class StudentReceipts
  {
    public const string PendingStatus = "PendingReview";
    public const string ConfirmedStatus = "Confirmed";

    /// <summary>The file name a receipt recorded from the finance spreadsheet carries instead of a screenshot.</summary>
    public const string ImportedFileName = "无凭证（财务总表导入）";

    /// <summary>Shown as the confirmer of a receipt confirmed by itself, on the receipt, its ledger row and the change log.</summary>
    public const string AutoConfirmedBy = "财务总表自动确认";

    private const string AutoConfirmReason = "财务总表记为已收，订单已完成，自动确认到账";
    private const string CheckRequest = "，请核对后确认到账";
    private const string FinishedStatus = "已完成";

    /// <summary>The actor of the startup sweep, for the change log.</summary>
    public static ClaimsPrincipal SystemActor { get; } =
      new(new ClaimsIdentity(new[] { new Claim(ClaimTypes.Name, AutoConfirmedBy) }, "system"));

    public static string Text(StudentPayment payment) =>
      $"{payment.PaymentType} {ChangeLog.Money(payment.Amount, payment.CurrencyCode)} · {ChangeLog.Date(payment.PaidAt)} · "
      + (payment.PaidToSchool ? $"学生直付学校（{payment.PaymentMethod}）" : payment.ReceivingAccount ?? payment.PaymentMethod);

    /// <summary>
    /// Finance requirement: a confirmed payment becomes a ledger row (LS-00001, 学生收款) that keeps the yuan amount and the
    /// rate it used.
    /// </summary>
    public static LedgerEntry LedgerRow(StudentApplication application, StudentPayment payment, string number, decimal cnyAmount,
      DateTime? rateDate, string? rateSource, string? note, string? userId, string? userName, DateTime now)
    {
      var currency = payment.CurrencyCode.ToUpperInvariant();
      return new LedgerEntry
      {
        Id = Guid.NewGuid(),
        Number = number,
        Date = payment.PaidAt.Date,
        StudentApplicationId = application.Id,
        StudentPaymentId = payment.Id,
        BusinessType = "线下游学",
        EntryType = "学生收款",
        Stage = payment.PaymentType,
        Amount = payment.Amount,
        CurrencyCode = currency,
        CnyAmount = cnyAmount,
        Rate = currency == "CNY" ? 1m : Math.Round(cnyAmount / payment.Amount, 6),
        RateDate = currency == "CNY" ? null : rateDate,
        RateSource = currency == "CNY" ? null : rateSource,
        Account = payment.ReceivingAccount ?? payment.PaymentMethod,
        Counterparty = payment.PayerName,
        Note = note,
        CreatedByUserId = userId,
        CreatedByName = userName,
        CreatedAt = now,
      };
    }

    /// <summary>
    /// The next LS number. Numbers handed out in this context but not saved yet count too, so confirming several receipts at
    /// once gives each its own number.
    /// </summary>
    public static async Task<string> NextLedgerNumberAsync(AppDbContext context, CancellationToken cancellationToken)
    {
      var saved = await OrderNumbers.NextAsync(context.LedgerEntries.Select(x => (string?)x.Number), OrderNumbers.LedgerPrefix, 5, cancellationToken);
      var pending = context.ChangeTracker.Entries<LedgerEntry>().Where(x => x.State == EntityState.Added).Select(x => (string?)x.Entity.Number).ToList();
      return pending.Count == 0 ? saved : OrderNumbers.Next(pending.Append(saved), OrderNumbers.LedgerPrefix, 5);
    }

    /// <summary>
    /// Confirms money the finance spreadsheet lists as received on orders that are finished (owner decision 2026-12-04: “这些钱
    /// 都是已经确认收到的，并且学生都学完了，你就自动确认”): pending receipts the import recorded (no file, no submitting employee)
    /// on 已完成 orders, in yuan, not paid to the school. Each gets the same 学生收款 ledger row and 收款状态 log entry as the
    /// confirm button; nobody is notified, since the students finished long ago. Receipts of orders that are not finished stay
    /// pending for the owner to check. Limited to <paramref name="applicationIds"/> when given. Saves; returns how many it confirmed.
    /// </summary>
    public static async Task<int> ConfirmImportedFinishedAsync(AppDbContext context, ClaimsPrincipal actor,
      IReadOnlyCollection<Guid>? applicationIds, CancellationToken cancellationToken)
    {
      var query = context.StudentPayments
        .Include(payment => payment.StudentApplication)
        .Where(payment => payment.ReviewStatus == PendingStatus && payment.SubmittedByUserId == null
          && payment.OriginalFileName == ImportedFileName && payment.FilePath == "" && !payment.PaidToSchool
          && payment.CurrencyCode == "CNY" && payment.Amount > 0
          && payment.StudentApplication != null && payment.StudentApplication.Status == FinishedStatus);
      if (applicationIds != null) query = query.Where(payment => applicationIds.Contains(payment.StudentApplicationId));
      var payments = await query.OrderBy(payment => payment.PaidAt).ThenBy(payment => payment.SubmittedAt).ToListAsync(cancellationToken);
      if (payments.Count == 0) return 0;

      var now = DateTime.UtcNow;
      var log = new ChangeLog(context, actor) { Reason = AutoConfirmReason };
      foreach (var payment in payments)
      {
        var application = payment.StudentApplication!;
        context.LedgerEntries.Add(LedgerRow(application, payment, await NextLedgerNumberAsync(context, cancellationToken), payment.Amount,
          null, null, AutoConfirmReason, null, AutoConfirmedBy, now));
        log.Field("StudentPayment", payment.Id.ToString(), application.Id, "收款状态", $"待确认 · {Text(payment)}", $"已确认到账 · {Text(payment)}");
        payment.ReviewStatus = ConfirmedStatus;
        payment.ReviewedByUserId = null;
        payment.ReviewedByName = AutoConfirmedBy;
        payment.ReviewedAt = now;
        payment.ReviewNote = AutoConfirmReason;
        payment.Note = payment.Note?.Replace(CheckRequest, string.Empty);
        payment.LastUpdated = now;
        application.LastUpdated = now;
      }
      await context.SaveChangesAsync(cancellationToken);
      return payments.Count;
    }
  }
}
