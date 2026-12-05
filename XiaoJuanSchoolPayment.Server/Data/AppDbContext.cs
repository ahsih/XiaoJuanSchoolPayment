using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Data
{
  public class AppDbContext : IdentityDbContext<SchoolUser>
  {
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    // Tables
    public DbSet<School> Schools { get; set; }
    public DbSet<SchoolRoom> SchoolRooms { get; set; } 
    public DbSet<SchoolLesson> SchoolLessons { get; set; }
    public DbSet<SchoolNote> SchoolNotes { get; set; }
    public DbSet<SchoolFee> SchoolFees { get; set; }
    public DbSet<SchoolPhoto> SchoolPhotos { get; set; }
    public DbSet<Currency> SchoolCurrency { get; set; }
    public DbSet<StudentApplication> StudentApplications { get; set; }
    public DbSet<StudentApplicationDocument> StudentApplicationDocuments { get; set; }
    public DbSet<StudentApplicationChange> StudentApplicationChanges { get; set; }
    public DbSet<StudentPayment> StudentPayments { get; set; }
    public DbSet<StudentSubmission> StudentSubmissions { get; set; }
    public DbSet<StudentReminderLog> StudentReminderLogs { get; set; }
    public DbSet<EmployeeNotification> EmployeeNotifications { get; set; }
    public DbSet<EmployeeNoticeSetting> EmployeeNoticeSettings { get; set; }
    public DbSet<EmployeeNoticeMute> EmployeeNoticeMutes { get; set; }
    public DbSet<EmployeeWeChatLink> EmployeeWeChatLinks { get; set; }
    public DbSet<EmployeeNoticeWeChat> EmployeeNoticeWeChats { get; set; }
    public DbSet<InvitationCode> InvitationCodes { get; set; }
    public DbSet<AccountVerificationCode> AccountVerificationCodes { get; set; }
    public DbSet<SchoolContentRevision> SchoolContentRevisions { get; set; }
    public DbSet<SchoolCommissionPolicy> SchoolCommissionPolicies { get; set; }
    public DbSet<SchoolCommissionRoomBasis> SchoolCommissionRoomBases { get; set; }
    public DbSet<SchoolQuoteAccess> SchoolQuoteAccess { get; set; }
    public DbSet<ChangeLogEntry> ChangeLogEntries { get; set; }
    public DbSet<ReceivingAccount> ReceivingAccounts { get; set; }
    public DbSet<StudentProfile> StudentProfiles { get; set; }
    public DbSet<LedgerEntry> LedgerEntries { get; set; }
    public DbSet<OnlineOrder> OnlineOrders { get; set; }
    public DbSet<OnlineOrderPayment> OnlineOrderPayments { get; set; }
    public DbSet<OnlineOrderRefund> OnlineOrderRefunds { get; set; }
    public DbSet<OnlinePartnerPayment> OnlinePartnerPayments { get; set; }
    public DbSet<OnlineSchedule> OnlineSchedules { get; set; }
    public DbSet<OnlineLesson> OnlineLessons { get; set; }
    public DbSet<OnlineTeacher> OnlineTeachers { get; set; }
    public DbSet<FinanceRule> FinanceRules { get; set; }
    public DbSet<SchoolPayment> SchoolPayments { get; set; }
    public DbSet<PayrollAdjustment> PayrollAdjustments { get; set; }
    public DbSet<PayrollRun> PayrollRuns { get; set; }
    public DbSet<PayrollLineCheck> PayrollLineChecks { get; set; }
    public DbSet<ExpenseClaim> ExpenseClaims { get; set; }
    public DbSet<FinanceBalance> FinanceBalances { get; set; }
    public DbSet<FinanceBalanceUse> FinanceBalanceUses { get; set; }
    public DbSet<CompanyExpense> CompanyExpenses { get; set; }
    public DbSet<ImportedIssue> ImportedIssues { get; set; }
    public DbSet<SchoolLibraryDocument> SchoolLibraryDocuments { get; set; }
    public DbSet<SchoolLibraryFileVersion> SchoolLibraryFileVersions { get; set; }
    public DbSet<StudentLibraryGrant> StudentLibraryGrants { get; set; }
    public DbSet<SchoolInvoiceFile> SchoolInvoiceFiles { get; set; }
    public DbSet<ReferralLead> ReferralLeads { get; set; }
    public DbSet<ReferralAgent> ReferralAgents { get; set; }
    public DbSet<AgentSettlement> AgentSettlements { get; set; }
    public DbSet<AgentSettlementLine> AgentSettlementLines { get; set; }
    public DbSet<StudentAccessLink> StudentAccessLinks { get; set; }
    public DbSet<StudentFeedback> StudentFeedbacks { get; set; }
    public DbSet<SchoolPayeeAccount> SchoolPayeeAccounts { get; set; }
    public DbSet<SchoolPaymentRequest> SchoolPaymentRequests { get; set; }
    public DbSet<StudentRefund> StudentRefunds { get; set; }
    public DbSet<SchoolCommissionReceipt> SchoolCommissionReceipts { get; set; }
    public DbSet<SchoolCommissionTransfer> SchoolCommissionTransfers { get; set; }
    public DbSet<SchoolCommissionAdjustment> SchoolCommissionAdjustments { get; set; }
    public DbSet<SchoolCommissionCheck> SchoolCommissionChecks { get; set; }
    public DbSet<ServerSecret> ServerSecrets { get; set; }
    public DbSet<OrderDeletionRequest> OrderDeletionRequests { get; set; }

    protected override void OnModelCreating(ModelBuilder builder)
    {
      base.OnModelCreating(builder);

      builder.Entity<SchoolLibraryDocument>().HasIndex(x => new { x.SchoolId, x.ArchivedAt });
      builder.Entity<SchoolLibraryDocument>()
        .HasOne(x => x.School)
        .WithMany()
        .HasForeignKey(x => x.SchoolId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<SchoolLibraryFileVersion>().HasIndex(x => new { x.DocumentId, x.VersionNumber }).IsUnique();
      builder.Entity<SchoolLibraryFileVersion>().HasIndex(x => x.ReviewStatus);
      builder.Entity<SchoolLibraryFileVersion>()
        .HasOne(x => x.Document)
        .WithMany(x => x.Versions)
        .HasForeignKey(x => x.DocumentId)
        .OnDelete(DeleteBehavior.Cascade);
      builder.Entity<StudentLibraryGrant>().HasIndex(x => new { x.StudentApplicationId, x.DocumentId }).IsUnique();
      builder.Entity<StudentLibraryGrant>()
        .HasOne(x => x.StudentApplication)
        .WithMany()
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Cascade);
      builder.Entity<StudentLibraryGrant>()
        .HasOne(x => x.Document)
        .WithMany()
        .HasForeignKey(x => x.DocumentId)
        .OnDelete(DeleteBehavior.Cascade);
      builder.Entity<SchoolInvoiceFile>().HasIndex(x => x.StudentApplicationId);
      builder.Entity<SchoolUser>().HasIndex(x => x.WeChatLoginOpenId).IsUnique();
      builder.Entity<StudentApplication>().HasIndex(x => x.WeChatBindCodeHash);
      builder.Entity<StudentApplicationChange>()
        .HasOne(x => x.StudentApplication)
        .WithMany(x => x.Changes)
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Cascade);
      builder.Entity<SchoolInvoiceFile>()
        .HasOne(x => x.StudentApplication)
        .WithMany()
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Cascade);
      builder.Entity<StudentProfile>().HasIndex(x => x.NameKey);
      builder.Entity<StudentProfile>().HasIndex(x => x.Phone);
      builder.Entity<StudentProfile>().HasIndex(x => x.ReferralCode).IsUnique();
      builder.Entity<StudentProfile>().Property(x => x.ReferralFeeAmount).HasPrecision(18, 2);
      builder.Entity<ReferralLead>().HasIndex(x => x.OpenId).IsUnique();
      builder.Entity<StudentAccessLink>().HasIndex(x => x.TokenHash).IsUnique();
      builder.Entity<StudentAccessLink>().HasOne(x => x.StudentApplication).WithMany().HasForeignKey(x => x.StudentApplicationId).OnDelete(DeleteBehavior.Cascade);
      builder.Entity<StudentFeedback>().HasOne(x => x.StudentApplication).WithMany().HasForeignKey(x => x.StudentApplicationId).OnDelete(DeleteBehavior.Cascade);
      builder.Entity<StudentApplication>().HasOne(x => x.ReferralAgent).WithMany().HasForeignKey(x => x.ReferralAgentId).OnDelete(DeleteBehavior.SetNull);
      builder.Entity<AgentSettlement>().HasOne(x => x.ReferralAgent).WithMany().HasForeignKey(x => x.ReferralAgentId).OnDelete(DeleteBehavior.Restrict);
      builder.Entity<AgentSettlement>().HasIndex(x => new { x.ReferralAgentId, x.PaidOn });
      builder.Entity<AgentSettlementLine>().HasOne(x => x.AgentSettlement).WithMany(x => x.Lines).HasForeignKey(x => x.AgentSettlementId).OnDelete(DeleteBehavior.Cascade);
      builder.Entity<AgentSettlementLine>().HasOne(x => x.StudentApplication).WithMany().HasForeignKey(x => x.StudentApplicationId).OnDelete(DeleteBehavior.Restrict);
      builder.Entity<SchoolUser>().HasIndex(x => x.ReferralAgentId);
      builder.Entity<ReferralLead>().HasIndex(x => x.ReferrerProfileId);
      builder.Entity<ReferralLead>().HasIndex(x => x.StudentProfileId);
      builder.Entity<StudentApplication>().HasIndex(x => x.OrderNumber).IsUnique();
      builder.Entity<StudentApplication>().HasIndex(x => x.StudentProfileId);
      builder.Entity<StudentApplication>()
        .HasOne(x => x.StudentProfile)
        .WithMany()
        .HasForeignKey(x => x.StudentProfileId)
        .OnDelete(DeleteBehavior.SetNull);
      builder.Entity<LedgerEntry>().HasIndex(x => x.Number).IsUnique();
      builder.Entity<LedgerEntry>().HasIndex(x => x.StudentPaymentId).IsUnique();
      builder.Entity<LedgerEntry>().HasIndex(x => x.Date);
      builder.Entity<LedgerEntry>()
        .HasOne(x => x.StudentApplication)
        .WithMany()
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<LedgerEntry>().HasIndex(x => x.OnlineOrderPaymentId).IsUnique();
      builder.Entity<LedgerEntry>()
        .HasOne(x => x.OnlineOrder)
        .WithMany()
        .HasForeignKey(x => x.OnlineOrderId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<OnlineOrder>().HasIndex(x => x.OrderNumber).IsUnique();
      builder.Entity<OnlineOrder>().HasIndex(x => x.ConsultantUserId);
      builder.Entity<OnlineOrder>()
        .HasOne(x => x.StudentProfile)
        .WithMany()
        .HasForeignKey(x => x.StudentProfileId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<OnlineOrderPayment>()
        .HasOne(x => x.OnlineOrder)
        .WithMany(x => x.Payments)
        .HasForeignKey(x => x.OnlineOrderId)
        .OnDelete(DeleteBehavior.Cascade);
      builder.Entity<OnlineOrderPayment>().HasIndex(x => new { x.ReviewStatus, x.SubmittedAt });
      builder.Entity<OnlineOrder>().HasIndex(x => x.PreviousOrderId);
      builder.Entity<OnlineOrderRefund>()
        .HasOne(x => x.OnlineOrder)
        .WithMany(x => x.Refunds)
        .HasForeignKey(x => x.OnlineOrderId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<OnlineOrderRefund>()
        .HasOne(x => x.OnlineOrderPayment)
        .WithMany()
        .HasForeignKey(x => x.OnlineOrderPaymentId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<OnlineOrderRefund>().HasIndex(x => new { x.Status, x.SubmittedAt });
      builder.Entity<OnlinePartnerPayment>()
        .HasOne(x => x.OnlineOrder)
        .WithMany(x => x.PartnerPayments)
        .HasForeignKey(x => x.OnlineOrderId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<OnlinePartnerPayment>().HasIndex(x => new { x.Status, x.SubmittedAt });
      builder.Entity<OnlinePartnerPayment>().HasIndex(x => x.TransferGroupId);
      builder.Entity<OnlineSchedule>()
        .HasOne(x => x.OnlineOrder)
        .WithMany(x => x.Schedules)
        .HasForeignKey(x => x.OnlineOrderId)
        .OnDelete(DeleteBehavior.Cascade);
      builder.Entity<OnlineSchedule>()
        .HasOne(x => x.Teacher)
        .WithMany()
        .HasForeignKey(x => x.TeacherId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<OnlineLesson>()
        .HasOne(x => x.OnlineOrder)
        .WithMany(x => x.Lessons)
        .HasForeignKey(x => x.OnlineOrderId)
        .OnDelete(DeleteBehavior.Cascade);
      builder.Entity<OnlineLesson>().HasIndex(x => new { x.OnlineOrderId, x.OriginalAt });
      builder.Entity<OnlineLesson>().HasIndex(x => x.At);
      builder.Entity<OnlineLesson>()
        .HasOne(x => x.Teacher)
        .WithMany()
        .HasForeignKey(x => x.TeacherId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<OnlineTeacher>().HasIndex(x => new { x.Partner, x.Name }).IsUnique();
      builder.Entity<FinanceRule>().HasIndex(x => new { x.Kind, x.EmployeeUserId, x.Key, x.EffectiveFrom });
      builder.Entity<SchoolPayment>()
        .HasOne(x => x.StudentApplication)
        .WithMany()
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Restrict);
      // Money requests and school receiving accounts (user decision 2026-12-03).
      builder.Entity<SchoolPayeeAccount>()
        .HasOne(x => x.School)
        .WithMany()
        .HasForeignKey(x => x.SchoolId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<SchoolPayeeAccount>().HasIndex(x => new { x.SchoolId, x.IsArchived });
      builder.Entity<SchoolPaymentRequest>()
        .HasOne(x => x.StudentApplication)
        .WithMany()
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<SchoolPaymentRequest>()
        .HasOne(x => x.SchoolPayeeAccount)
        .WithMany()
        .HasForeignKey(x => x.SchoolPayeeAccountId)
        .OnDelete(DeleteBehavior.SetNull);
      builder.Entity<SchoolPaymentRequest>().HasIndex(x => new { x.Status, x.SubmittedAt });
      builder.Entity<StudentRefund>()
        .HasOne(x => x.StudentApplication)
        .WithMany()
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<StudentRefund>()
        .HasOne(x => x.StudentPayment)
        .WithMany(x => x.Refunds)
        .HasForeignKey(x => x.StudentPaymentId)
        .OnDelete(DeleteBehavior.Restrict);
      builder.Entity<StudentRefund>().HasIndex(x => new { x.Status, x.SubmittedAt });
      builder.Entity<SchoolCommissionReceipt>().HasIndex(x => new { x.Holder, x.ReceivedAt });
      builder.Entity<SchoolCommissionTransfer>().HasIndex(x => new { x.FromHolder, x.Date });
      builder.Entity<SchoolCommissionTransfer>().HasIndex(x => new { x.ToHolder, x.Date });
      builder.Entity<SchoolCommissionAdjustment>().HasIndex(x => new { x.Holder, x.Date });
      builder.Entity<SchoolCommissionCheck>().HasIndex(x => new { x.Holder, x.Date });
      builder.Entity<StudentPayment>().HasIndex(x => x.FileSha256);
      builder.Entity<StudentPayment>().HasIndex(x => x.PaymentGroupId);
      builder.Entity<OnlineOrderPayment>().HasIndex(x => x.FileSha256);
      builder.Entity<PayrollAdjustment>().HasIndex(x => new { x.EmployeeUserId, x.Month });
      builder.Entity<PayrollRun>().HasIndex(x => new { x.EmployeeUserId, x.Month }).IsUnique();
      builder.Entity<PayrollLineCheck>().HasIndex(x => new { x.EmployeeUserId, x.LineKey }).IsUnique();
      builder.Entity<ExpenseClaim>().HasIndex(x => x.Number).IsUnique();
      builder.Entity<ExpenseClaim>().HasIndex(x => new { x.EmployeeUserId, x.Status });
      builder.Entity<ExpenseClaim>().HasIndex(x => x.StudentApplicationId);
      builder.Entity<ExpenseClaim>().HasIndex(x => x.PlatformOrderNumber);
      builder.Entity<FinanceBalance>().HasIndex(x => x.Number).IsUnique();
      builder.Entity<FinanceBalanceUse>()
        .HasOne(x => x.FinanceBalance)
        .WithMany(x => x.Uses)
        .HasForeignKey(x => x.FinanceBalanceId)
        .OnDelete(DeleteBehavior.Cascade);
      builder.Entity<CompanyExpense>().HasIndex(x => x.ProfitMonth);

      builder.Entity<ReceivingAccount>().HasIndex(x => x.Name).IsUnique();
      builder.Entity<ChangeLogEntry>().HasIndex(x => new { x.EntityType, x.EntityId, x.ChangedAt });
      builder.Entity<ChangeLogEntry>().HasIndex(x => new { x.StudentApplicationId, x.ChangedAt });
      builder.Entity<OrderDeletionRequest>().HasIndex(x => new { x.Status, x.RequestedAt });
      builder.Entity<OrderDeletionRequest>().HasIndex(x => x.StudentApplicationId);
      builder.Entity<OrderDeletionRequest>().HasIndex(x => x.OnlineOrderId);

      builder.Entity<StudentApplication>().HasIndex(x => x.ConsultantUserId);
      builder.Entity<StudentApplication>().HasIndex(x => x.AssistantUserId);

      builder.Entity<SchoolQuoteAccess>(entity =>
      {
        entity.HasKey(x => x.PagePath);
        entity.Property(x => x.PagePath).HasMaxLength(200);
        entity.Property(x => x.UpdatedBy).HasMaxLength(256);
      });

      builder.Entity<StudentApplication>()
        .HasOne(x => x.StudentUser)
        .WithMany()
        .HasForeignKey(x => x.StudentUserId)
        .OnDelete(DeleteBehavior.Restrict);

      builder.Entity<StudentApplication>()
        .HasOne(x => x.School)
        .WithMany()
        .HasForeignKey(x => x.SchoolId)
        .OnDelete(DeleteBehavior.Restrict);

      builder.Entity<StudentApplicationDocument>()
        .HasOne(x => x.StudentApplication)
        .WithMany(x => x.Documents)
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Cascade);

      builder.Entity<StudentPayment>()
        .HasOne(x => x.StudentApplication)
        .WithMany(x => x.Payments)
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Cascade);

      builder.Entity<StudentPayment>()
        .HasIndex(x => new { x.ReviewStatus, x.SubmittedAt });

      builder.Entity<StudentSubmission>()
        .HasOne(x => x.StudentApplication)
        .WithMany(x => x.Submissions)
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Cascade);

      builder.Entity<StudentSubmission>()
        .HasIndex(x => new { x.ReviewStatus, x.SubmittedAt });

      builder.Entity<StudentReminderLog>()
        .HasOne(x => x.StudentApplication)
        .WithMany()
        .HasForeignKey(x => x.StudentApplicationId)
        .OnDelete(DeleteBehavior.Cascade);

      builder.Entity<StudentReminderLog>()
        .HasIndex(x => new { x.StudentApplicationId, x.Kind, x.ReminderKey })
        .IsUnique();

      builder.Entity<InvitationCode>()
        .HasIndex(x => x.CodeHash)
        .IsUnique();

      builder.Entity<InvitationCode>()
        .HasIndex(x => x.CreatedByUserId);

      builder.Entity<AccountVerificationCode>()
        .HasIndex(x => new { x.Account, x.Purpose, x.CreatedAt });

      builder.Entity<SchoolUser>()
        .HasIndex(x => x.PhoneNumber)
        .IsUnique();

      builder.Entity<SchoolContentRevision>()
        .HasIndex(x => new { x.SchoolId, x.Version })
        .IsUnique();

      builder.Entity<SchoolContentRevision>()
        .HasIndex(x => new { x.SchoolId, x.Status });

      builder.Entity<SchoolContentRevision>()
        .HasOne(x => x.School)
        .WithMany()
        .HasForeignKey(x => x.SchoolId)
        .OnDelete(DeleteBehavior.Cascade);

      builder.Entity<SchoolCommissionPolicy>()
        .HasIndex(x => x.PolicyCode)
        .IsUnique();

      builder.Entity<SchoolCommissionPolicy>()
        .HasOne(x => x.School)
        .WithMany()
        .HasForeignKey(x => x.SchoolId)
        .OnDelete(DeleteBehavior.Restrict);

      builder.Entity<SchoolCommissionRoomBasis>()
        .HasIndex(x => new { x.SchoolCommissionPolicyId, x.RoomCode })
        .IsUnique();

      builder.Entity<SchoolCommissionRoomBasis>()
        .HasOne(x => x.SchoolCommissionPolicy)
        .WithMany(x => x.RoomBases)
        .HasForeignKey(x => x.SchoolCommissionPolicyId)
        .OnDelete(DeleteBehavior.Cascade);

      builder.Entity<EmployeeNotification>()
        .HasIndex(x => new { x.RecipientUserId, x.CreatedAt });
      builder.Entity<EmployeeNotification>()
        .HasIndex(x => new { x.RecipientUserId, x.ReadAt });
      builder.Entity<EmployeeNotification>()
        .HasIndex(x => x.TopicKey);
      builder.Entity<EmployeeNoticeMute>()
        .HasKey(x => new { x.UserId, x.SettingKey });
      builder.Entity<EmployeeNoticeWeChat>()
        .HasKey(x => new { x.UserId, x.SettingKey });

      // Last, so it sees every DateTime property configured above.
      UtcDateTimes.Apply(builder);
    }
  }
}
