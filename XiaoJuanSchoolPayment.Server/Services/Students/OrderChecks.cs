using System.Text.RegularExpressions;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// Red flags on an order (user decision 2026-12-02: the system checks, the consultant only looks at what is red). A "red" flag must
  /// be fixed or accepted as checked (StudentApplication.CheckedFlags) before the order can be submitted for review; "info" only informs.
  /// The pinyin check runs in the browser (it needs the pinyin dictionary). Keep the texts short: they show in the order panel.
  /// </summary>
  public static partial class OrderChecks
  {
    public const string Red = "red";
    public const string Info = "info";
    /// <summary>Shown in yellow and on 我的待办, but does not block submitting for review.</summary>
    public const string Warn = "warn";

    public static List<OrderCheckDTO> For(StudentApplication a, bool returning)
    {
      var list = new List<OrderCheckDTO>();
      // Checks are for students not yet at school; a student who has started is done (user decision 2026-12-03).
      if (Controllers.StudentApplicationsController.HasStarted(a)) return list;
      void Add(string key, string level, string text) => list.Add(new OrderCheckDTO { Key = key, Level = level, Text = text });
      var p = a.StudentProfile;
      if (a.SchoolPending) Add("school-pending", Info, "定金已交，学校和日期待定：学生只看到公司通用资料。");
      if (a.StartDate is DateTime start && start.DayOfWeek != DayOfWeek.Sunday)
      {
        Add("start-sunday", Red, $"开始日期 {start:yyyy-MM-dd} 不是周日（一般周日到校）。");
      }
      if (p == null) Add("profile", Red, "还没有关联学生档案。");
      else
      {
        if (string.IsNullOrWhiteSpace(p.Gender)) Add("gender", Red, "学生档案没有填性别（住宿按性别安排）。");
        if (string.IsNullOrWhiteSpace(p.PassportNumber) || p.PassportExpiry == null) Add("passport-number", Red, "学生档案没有填护照号或护照有效期。");
        else
        {
          // User decision 2026-12-02: warn at one year before entry, red at six months (entry or end of the stay), because the
          // airline or immigration may refuse a passport that runs out soon.
          var expiry = p.PassportExpiry.Value.Date;
          var entry = (a.StartDate ?? DateTime.UtcNow.AddHours(8)).Date;
          if (expiry < entry.AddMonths(6)) Add("passport-expiry", Red, $"护照 {expiry:yyyy-MM-dd} 到期，入学时有效期不到 6 个月，可能无法出行，请先换护照。");
          else if (a.EndDate is DateTime end && expiry < end.Date.AddMonths(6)) Add("passport-expiry", Red, $"护照 {expiry:yyyy-MM-dd} 到期，离结课不到 6 个月，请先换护照或确认学校和签证延期要求。");
          else if (expiry < entry.AddYears(1)) Add("passport-year", Warn, $"护照 {expiry:yyyy-MM-dd} 到期，入学时有效期不到 1 年，请提醒学生留意（可能影响签证和出行）。");
        }
        if (string.IsNullOrWhiteSpace(p.EmergencyContactName) || string.IsNullOrWhiteSpace(p.EmergencyContactPhone))
        {
          Add("emergency", Red, "没有紧急联系人姓名或电话。");
        }
        else if (Digits(p.EmergencyContactPhone) == Digits(a.StudentPhone)) Add("emergency-same", Red, "紧急联系人电话和学生本人一样。");
        if (p.BirthDate is DateTime birth)
        {
          var at = a.StartDate ?? DateTime.UtcNow;
          var age = at.Year - birth.Year - (at.Date < birth.Date.AddYears(at.Year - birth.Year) ? 1 : 0);
          if (age < 18 && (string.IsNullOrWhiteSpace(p.GuardianName) || string.IsNullOrWhiteSpace(p.GuardianPhone)))
          {
            Add("guardian", Red, "未满 18 岁，请填监护人姓名和电话。");
          }
          if (age < 15 && a.Country == "菲律宾") Add("weg", Info, "15 岁以下不跟父母同行入境菲律宾通常要办 WEG，以学校和移民局当时的要求为准。");
        }
        else Add("birth", Red, "学生档案没有填出生日期。");
      }
      var phone = Digits(a.StudentPhone);
      if (phone.Length > 0 && !(phone.Length == 11 && phone[0] == '1') && !(a.StudentPhone ?? "").TrimStart().StartsWith('+'))
      {
        Add("phone", Red, "手机号不是 11 位（国外号码请以 + 开头）。");
      }
      if (!string.IsNullOrWhiteSpace(a.StudentEmail) && !EmailPattern().IsMatch(a.StudentEmail)) Add("email", Red, "邮箱格式不对。");
      if (a.QuoteAmount == null && !a.SchoolPending) Add("quote", Red, "还没有填学生报价。");
      if (a.QuoteDifferenceReason != null) Add("quote-diff", Info, $"学生报价和系统报价不同：{a.QuoteDifferenceReason}");
      var hasPassport = a.Documents.Any(d => d.DocumentType == "护照首页" && !d.IsPendingDeletion) ||
        a.Submissions.Any(s => s.DocumentType == "护照首页" && s.ReviewStatus != "Returned");
      // A renewal uses the passport of the order it follows (user decision 2026-12-04); a new passport still has to be uploaded.
      if (!hasPassport && a.PreviousApplicationId != null) Add("passport-file", Info, "护照首页在上一张订单里；学生换了护照的，请上传新护照。");
      else if (!hasPassport) Add("passport-file", Red, "还没有护照首页（顾问上传，或学生用专属链接上传）。");
      if (returning) Add("returning", Info, "老生：学校规定老生免注册费的，报价里请选老生。");
      // 走读 (user request 2026-12-05): the price is the school's walk-in price and dormitory fees do not apply.
      if (a.NoAccommodation)
      {
        Add("walk-in", Info, "走读：学费按学校走读价，宿舍相关的到校杂费（电费、水费、宿舍管理费等）一般不收，以学校费用表为准。");
        if (string.IsNullOrWhiteSpace(a.StayAddress)) Add("walk-in-address", Warn, "走读学生还没填住在哪里（接机送到哪里、有事找人用）。");
      }
      // 学生能看到 is ticked by hand (user request 2026-12-05); an order with nothing ticked shows the student only school and dates.
      var hiddenSections = (a.StudentHiddenSections ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
      if (Controllers.StudentApplicationsController.HiddenSectionNames.Keys.All(hiddenSections.Contains))
      {
        Add("visible-none", Warn, "“学生能看到”一项都没勾：学生只看到学校、日期和申请进度。");
      }
      return list;
    }

    /// <summary>The red flags not yet accepted as checked; submitting for review is refused while any is left.</summary>
    public static List<OrderCheckDTO> Open(StudentApplication a, bool returning)
    {
      var accepted = (a.CheckedFlags ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries).ToHashSet();
      return For(a, returning).Where(x => x.Level == Red && !accepted.Contains(x.Key)).ToList();
    }

    private static string Digits(string? value) => new((value ?? "").Where(char.IsDigit).ToArray());

    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$")]
    private static partial Regex EmailPattern();
  }
}
