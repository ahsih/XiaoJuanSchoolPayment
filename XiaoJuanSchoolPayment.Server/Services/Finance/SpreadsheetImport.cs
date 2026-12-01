using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Controllers;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Services.Finance
{
  public sealed class ImportMappingDTO
  {
    /// <summary>School text → database school id, or "new:<name>" for a backend-only school created by the import.</summary>
    public Dictionary<string, string> Schools { get; set; } = new();
    /// <summary>Upper-cased person name → employee user id (empty = leave unlinked).</summary>
    public Dictionary<string, string?> Employees { get; set; } = new();
    /// <summary>Account text → standard receiving account name (empty = keep the text as it is).</summary>
    public Dictionary<string, string?> Accounts { get; set; } = new();
  }

  public sealed class ImportChoiceDTO
  {
    public required string Text { get; set; }
    public int Count { get; set; }
    public string? Suggested { get; set; }
    public string? SuggestedLabel { get; set; }
  }

  public sealed class ImportPreviewDTO
  {
    public Dictionary<string, int> Counts { get; set; } = new();
    public List<string> Conflicts { get; set; } = new();
    public List<string> Warnings { get; set; } = new();
    public List<ImportChoiceDTO> Schools { get; set; } = new();
    public List<ImportChoiceDTO> Employees { get; set; } = new();
    public List<ImportChoiceDTO> Accounts { get; set; } = new();
    /// <summary>Ledger totals in the spreadsheet by entry type (yuan), to compare after the import.</summary>
    public Dictionary<string, decimal> LedgerTotals { get; set; } = new();
  }

  /// <summary>
  /// Imports the finance spreadsheet (思达启航财务总表) with its original numbers (LX, OL, LS, BAL), as the requirement asks: offline
  /// orders from 学生利润总表, online orders from 线上课程明细, payments, school payments, refunds and other money from 收付款流水,
  /// balances from 余额与待收佣金 and the open items of 问题明细. Payments come only from the ledger sheet (the order sheet's paid
  /// columns are derived from it). Everything happens in one transaction and is refused when any number already exists.
  /// Ledger rows without a date are placed on the order's deposit date and marked 【日期待补】.
  /// </summary>
  public sealed class SpreadsheetImport
  {
    public const string DateMissing = "【日期待补】";
    private const string Importer = "财务总表导入";
    private static readonly string[] CardConsultants = { "Jenny", "Lemon", "Perrin", "Iris", "Lisa" };
    // Not \b: .NET counts Chinese characters as word characters, so "订单LX-0075" would not match.
    private static readonly Regex OrderNumber = new(@"(?<![A-Za-z0-9])(LX|OL)-\d{3,5}(?!\d)", RegexOptions.Compiled);
    private static readonly string[] ResolvedStatuses = { "已自动修复", "已解决", "已补齐" };
    private static readonly string[] SchoolNoise = { "菲律宾", "宿务", "碧瑶", "克拉克", "伊洛伊洛", "怡朗", "马尼拉", "语言学校", "主校区", "校区", "学校", "ACADEMY", "ENGLISH", "INTERNATIONAL", "LANGUAGE", "SCHOOL", "CAMPUS", "MAIN" };

    private readonly XlsxReader _book;
    private readonly List<string?[]> _offline;
    private readonly List<string?[]> _online;
    private readonly List<string?[]> _ledger;
    private readonly List<string?[]> _balances;
    private readonly List<string?[]> _issues;

    public SpreadsheetImport(Stream xlsx)
    {
      _book = new XlsxReader(xlsx);
      _offline = _book.Rows("学生利润总表").Skip(1).Where(r => Is(XlsxReader.Cell(r, 47), "LX-")).ToList();
      _online = _book.Rows("线上课程明细").Skip(1).Where(r => Is(XlsxReader.Cell(r, 0), "OL-")).ToList();
      _ledger = _book.Rows("收付款流水").Skip(1).Where(r => Is(XlsxReader.Cell(r, 0), "LS-")).ToList();
      _balances = _book.Rows("余额与待收佣金").Where(r => Is(XlsxReader.Cell(r, 0), "BAL-")).ToList();
      _issues = _book.Rows("问题明细").Skip(1).Where(r => !string.IsNullOrWhiteSpace(XlsxReader.Cell(r, 3))).ToList();
    }

    private static bool Is(string? value, string prefix) => value != null && value.StartsWith(prefix, StringComparison.OrdinalIgnoreCase);
    private static string Key(string name) => name.Trim().ToUpperInvariant();

    // ----- preview -----

    public async Task<ImportPreviewDTO> PreviewAsync(AppDbContext context, CancellationToken cancellationToken)
    {
      var preview = new ImportPreviewDTO
      {
        Counts = new()
        {
          ["线下订单"] = _offline.Count, ["线上订单"] = _online.Count, ["收付款流水"] = _ledger.Count, ["余额"] = _balances.Count,
          ["未解决的问题"] = _issues.Count(r => !IsResolved(XlsxReader.Cell(r, 6))),
        },
      };
      if (_offline.Count == 0 && _online.Count == 0 && _ledger.Count == 0) preview.Warnings.Add("没有找到“学生利润总表”“线上课程明细”或“收付款流水”，请确认上传的是财务总表。");

      await ConflictsAsync(context, preview.Conflicts, cancellationToken);
      var repeated = _offline.GroupBy(r => XlsxReader.Cell(r, 47)!).Where(g => g.Count() > 1).Select(g => g.Key).ToList();
      if (repeated.Count > 0) preview.Warnings.Add($"学生利润总表里这些订单号用了不止一次：{string.Join("、", repeated)}。后出现的那张会编成“原编号-2”导入，流水仍挂在第一张上，并进异常待办（订单号重复）。");
      foreach (var group in _ledger.GroupBy(r => XlsxReader.Cell(r, 5) ?? "未分类"))
      {
        preview.LedgerTotals[group.Key] = group.Sum(r => XlsxReader.Number(r, 7) ?? 0);
      }
      var noDate = _ledger.Count(r => XlsxReader.Date(r, 1) == null);
      if (noDate > 0) preview.Warnings.Add($"{noDate} 条流水没有日期，会放在订单的定金日期上并标“{DateMissing}”，进异常待办。");
      var noStart = _offline.Count(r => XlsxReader.Date(r, 6) == null);
      if (noStart > 0) preview.Warnings.Add($"{noStart} 张线下订单没有入学日期，导入后状态为保留。");

      var schools = await context.Schools.AsNoTracking().Select(x => new { x.Id, x.Name }).ToListAsync(cancellationToken);
      foreach (var group in _offline.GroupBy(r => (XlsxReader.Cell(r, 4) ?? "未填学校").Trim()).OrderByDescending(g => g.Count()))
      {
        var match = SuggestSchool(group.Key, schools.Select(x => (x.Id, x.Name)));
        preview.Schools.Add(new ImportChoiceDTO { Text = group.Key, Count = group.Count(), Suggested = match?.Id.ToString(), SuggestedLabel = match?.Name });
      }

      var employees = await EmployeesAsync(context, cancellationToken);
      foreach (var group in PersonNames().GroupBy(Key).OrderByDescending(g => g.Count()))
      {
        var match = employees.FirstOrDefault(e => Key(e.Name).Contains(group.Key) || Key(e.Email ?? "").StartsWith(group.Key));
        preview.Employees.Add(new ImportChoiceDTO { Text = group.First(), Count = group.Count(), Suggested = match.Id, SuggestedLabel = match.Name });
      }

      var accounts = await context.ReceivingAccounts.AsNoTracking().Where(x => x.Active).Select(x => x.Name).ToListAsync(cancellationToken);
      var accountTexts = _ledger.Select(r => XlsxReader.Cell(r, 8)).Where(x => !string.IsNullOrWhiteSpace(x)).Select(x => x!.Trim());
      foreach (var group in accountTexts.GroupBy(x => x).OrderByDescending(g => g.Count()))
      {
        var match = accounts.FirstOrDefault(a => a == group.Key);
        preview.Accounts.Add(new ImportChoiceDTO { Text = group.Key, Count = group.Count(), Suggested = match, SuggestedLabel = match });
      }
      return preview;
    }

    private static bool IsResolved(string? status) => status != null && ResolvedStatuses.Any(status.StartsWith);

    private async Task ConflictsAsync(AppDbContext context, List<string> conflicts, CancellationToken cancellationToken)
    {
      var lx = _offline.Select(r => XlsxReader.Cell(r, 47)!).ToList();
      var ol = _online.Select(r => XlsxReader.Cell(r, 0)!).ToList();
      var ls = _ledger.Select(r => XlsxReader.Cell(r, 0)!).ToList();
      var bal = _balances.Select(r => XlsxReader.Cell(r, 0)!).ToList();
      conflicts.AddRange(await context.StudentApplications.Where(x => x.OrderNumber != null && lx.Contains(x.OrderNumber)).Select(x => x.OrderNumber!).ToListAsync(cancellationToken));
      conflicts.AddRange(await context.OnlineOrders.Where(x => ol.Contains(x.OrderNumber)).Select(x => x.OrderNumber).ToListAsync(cancellationToken));
      conflicts.AddRange(await context.LedgerEntries.Where(x => ls.Contains(x.Number)).Select(x => x.Number).ToListAsync(cancellationToken));
      conflicts.AddRange(await context.FinanceBalances.Where(x => bal.Contains(x.Number)).Select(x => x.Number).ToListAsync(cancellationToken));
      // A repeated order number in 学生利润总表 is imported with a suffix and flagged (see CommitAsync); other repeats block the import.
      foreach (var duplicate in ol.Concat(ls).Concat(bal).GroupBy(x => x).Where(g => g.Count() > 1)) conflicts.Add($"{duplicate.Key}（表里重复）");
    }

    private IEnumerable<string> PersonNames()
    {
      foreach (var row in _offline)
      {
        foreach (var name in Names(XlsxReader.Cell(row, 7)).Concat(Names(XlsxReader.Cell(row, 8)))) yield return name;
      }
      foreach (var row in _online)
      {
        foreach (var name in Names(XlsxReader.Cell(row, 2)).Concat(Names(XlsxReader.Cell(row, 3)))) yield return name;
      }
    }

    /// <summary>"IRIS＋LISA（各50%）", "Jenny、Perrin", "Lisa / Iris" → the separate names.</summary>
    private static List<string> Names(string? text)
    {
      if (string.IsNullOrWhiteSpace(text)) return new();
      var clean = Regex.Replace(text, @"[（(][^）)]*[）)]", "");
      return clean.Split(new[] { '＋', '+', '、', '/', ',', '，', '&', '＆' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Where(x => x.Length is > 0 and <= 30 && !x.All(char.IsDigit)).ToList();
    }

    private static (Guid Id, string Name)? SuggestSchool(string text, IEnumerable<(Guid Id, string Name)> schools)
    {
      // First keep the city (伊洛伊洛WE is the Iloilo campus, not Clark), then match on the bare school name.
      static string Core(string value, bool keepCity)
      {
        var upper = value.ToUpperInvariant().Replace("'", "").Replace("’", "");
        foreach (var noise in SchoolNoise.Skip(keepCity ? 7 : 0)) upper = upper.Replace(noise, "");
        if (keepCity) upper = upper.Replace("菲律宾", "");
        return new string(upper.Where(char.IsLetterOrDigit).ToArray());
      }
      foreach (var keepCity in new[] { true, false })
      {
        var core = Core(text, keepCity);
        if (core.Length < 2) continue;
        var candidates = schools.Select(s => (s.Id, s.Name, Core: Core(s.Name, keepCity))).Where(s => s.Core.Length >= 2).ToList();
        var exact = candidates.FirstOrDefault(s => s.Core == core);
        if (exact.Name != null) return (exact.Id, exact.Name);
        var close = candidates.Where(s => s.Core.StartsWith(core) || core.StartsWith(s.Core) || (core.Length >= 4 && s.Core.Contains(core)))
          .OrderBy(s => Math.Abs(s.Core.Length - core.Length)).FirstOrDefault();
        if (close.Name != null) return (close.Id, close.Name);
      }
      return null;
    }

    private static async Task<List<(string Id, string Name, string? Email)>> EmployeesAsync(AppDbContext context, CancellationToken cancellationToken)
    {
      var roles = await context.Roles.Where(r => r.Name == "Admin" || r.Name == "Manager" || r.Name == "Staff").Select(r => r.Id).ToListAsync(cancellationToken);
      var ids = await context.UserRoles.Where(x => roles.Contains(x.RoleId)).Select(x => x.UserId).Distinct().ToListAsync(cancellationToken);
      return (await context.Users.AsNoTracking().Where(x => ids.Contains(x.Id)).Select(x => new { x.Id, x.FirstName, x.LastName, x.Email }).ToListAsync(cancellationToken))
        .Select(x => (x.Id, $"{x.FirstName} {x.LastName}".Trim(), x.Email)).ToList();
    }

    // ----- commit -----

    public async Task<Dictionary<string, int>> CommitAsync(AppDbContext context, ImportMappingDTO mapping, CancellationToken cancellationToken)
    {
      var conflicts = new List<string>();
      await ConflictsAsync(context, conflicts, cancellationToken);
      if (conflicts.Count > 0) throw new InvalidOperationException($"这些编号已经存在：{string.Join("、", conflicts.Take(10))}{(conflicts.Count > 10 ? " 等" : "")}，导入已取消。");

      var now = DateTime.UtcNow;
      var today = now.AddHours(8).Date;
      var counts = new Dictionary<string, int>();
      void Count(string key) => counts[key] = counts.GetValueOrDefault(key) + 1;

      // Schools: mapped ids, or backend-only schools created once per name.
      var schoolIds = new Dictionary<string, Guid>();
      foreach (var (text, target) in mapping.Schools)
      {
        if (target.StartsWith("new:"))
        {
          var name = target[4..].Trim();
          var existing = await context.Schools.FirstOrDefaultAsync(x => x.Name == name, cancellationToken);
          if (existing == null)
          {
            existing = new Data.Models.School { Id = Guid.NewGuid(), Name = name, CreatedDate = now };
            context.Schools.Add(existing);
            Count("新建学校");
          }
          schoolIds[text] = existing.Id;
        }
        else if (Guid.TryParse(target, out var id)) schoolIds[text] = id;
      }
      var employees = mapping.Employees.Where(x => !string.IsNullOrWhiteSpace(x.Value)).ToDictionary(x => Key(x.Key), x => x.Value!);
      string? Employee(string? name) => name == null ? null : employees.GetValueOrDefault(Key(name));
      string? Account(string? text)
      {
        if (string.IsNullOrWhiteSpace(text)) return null;
        var mapped = mapping.Accounts.GetValueOrDefault(text.Trim());
        return string.IsNullOrWhiteSpace(mapped) ? text.Trim() : mapped;
      }

      // Student records, one per name (existing records with the same name are reused).
      var profiles = (await context.StudentProfiles.ToListAsync(cancellationToken)).GroupBy(x => x.NameKey).ToDictionary(g => g.Key, g => g.First());
      StudentProfile? Profile(string? name)
      {
        if (string.IsNullOrWhiteSpace(name) || Names(name).Count > 1) return null;
        var key = StudentProfilesController.NameKey(name);
        if (key.Length == 0) return null;
        if (profiles.TryGetValue(key, out var profile)) return profile;
        profile = new StudentProfile
        {
          Id = Guid.NewGuid(), PassportName = name.Trim(), NameKey = key, ChineseName = name.Any(c => c >= 0x4e00 && c <= 0x9fff) ? name.Trim() : null,
          Note = "财务总表导入：护照姓名、手机号等待补。", CreatedByName = Importer, CreatedAt = now, LastUpdated = now,
        };
        context.StudentProfiles.Add(profile);
        profiles[key] = profile;
        Count("学生档案");
        return profile;
      }

      // Offline orders.
      var orders = new Dictionary<string, StudentApplication>();
      var fallbackSchool = schoolIds.Values.FirstOrDefault();
      foreach (var row in _offline)
      {
        var original = XlsxReader.Cell(row, 47)!;
        var number = original;
        for (var copy = 2; orders.ContainsKey(number); copy++) number = $"{original}-{copy}";
        var schoolText = (XlsxReader.Cell(row, 4) ?? "未填学校").Trim();
        if (!schoolIds.TryGetValue(schoolText, out var schoolId)) throw new InvalidOperationException($"{number} 的学校“{schoolText}”还没有对应，请在导入页面选好学校。");
        var people = Names(XlsxReader.Cell(row, 1));
        if (people.Count == 0) people.Add(XlsxReader.Cell(row, 1) ?? "未填姓名");
        var start = XlsxReader.Date(row, 6);
        var weeks = (int?)XlsxReader.Number(row, 5);
        var status = XlsxReader.Cell(row, 37) ?? "";
        var cancelled = status.Contains("取消");
        var orderStatus = cancelled ? "已取消" : start == null ? "保留"
          : start > today ? "已注册" : weeks is > 0 && start.Value.AddDays(weeks.Value * 7) < today ? "已完成" : "已入学";
        var members = people.Skip(1).Select((name, i) => new StudentApplicationMemberDTO { Key = $"m{i + 2}", Name = name, Relationship = "同行人" }).ToList();
        var plans = new[] { "primary" }.Concat(members.Select(m => m.Key)).Select((participant, i) => new StudentApplicationPlanDTO
        {
          Key = $"course-{i + 1}", ParticipantKey = participant, Name = XlsxReader.Cell(row, 3) ?? schoolText, StartDate = start, Weeks = weeks is > 0 and <= 104 ? weeks : null,
          EndDate = start != null && weeks is > 0 ? start.Value.AddDays(weeks.Value * 7 - 1) : null,
        }).ToList();
        var receivable = XlsxReader.Number(row, 9);
        var main = Names(XlsxReader.Cell(row, 7)).FirstOrDefault();
        var notes = string.Join("\n", new[] { XlsxReader.Cell(row, 38), cancelled ? null : status.Length > 0 ? $"财务总表收款状态：{status}" : null }.Where(x => !string.IsNullOrWhiteSpace(x)));
        var cancelDate = XlsxReader.Date(row, 45);
        var deposit = XlsxReader.Date(row, 10);
        var order = new StudentApplication
        {
          Id = Guid.NewGuid(), OrderNumber = number, StudentFirstName = people[0], StudentProfileId = Profile(XlsxReader.Cell(row, 1))?.Id,
          Country = XlsxReader.Cell(row, 2), SchoolId = schoolId, Status = orderStatus, EnrollmentType = members.Count > 0 ? "多人同行" : "单人报名",
          EnrollmentDate = deposit ?? (start != null && start < today ? start : null), StartDate = start, EndDate = plans[0].EndDate,
          MembersJson = members.Count == 0 ? null : JsonSerializer.Serialize(members), CoursePlansJson = JsonSerializer.Serialize(plans),
          CourseName = Limit(XlsxReader.Cell(row, 3), 200), ConsultantUserId = Employee(main), AssistantUserId = Employee(Names(XlsxReader.Cell(row, 8)).FirstOrDefault()),
          ConsultantName = CardConsultants.FirstOrDefault(c => string.Equals(c, main, StringComparison.OrdinalIgnoreCase)),
          FeeItemsJson = receivable is > 0 ? JsonSerializer.Serialize(new[] { new StudentFeeItemDTO { Key = "import-total", Name = "应收总额（财务总表）", Amount = receivable.Value, CurrencyCode = "CNY" } }) : null,
          QuoteAmount = receivable is > 0 ? receivable : null, QuoteCurrencyCode = receivable is > 0 ? "CNY" : null, QuoteCnyAmount = receivable is > 0 ? receivable : null,
          ReferrerName = Limit(XlsxReader.Cell(row, 28), 100), ReferralFee = XlsxReader.Number(row, 29) is > 0 ? XlsxReader.Number(row, 29) : null,
          CancelReason = cancelled ? Limit(string.Join("；", new[] { status, XlsxReader.Cell(row, 46) }.Where(x => !string.IsNullOrWhiteSpace(x))), 500) : null,
          // No date in the sheet: left empty, so the cancellation counts in no month's 本月取消 (not the import day).
          CancelledAt = cancelled ? cancelDate ?? XlsxReader.Date(row, 44) : null,
          InternalNotes = Limit(notes, 2000), CreatedAt = now, LastUpdated = now, ReviewStatus = "Published", PublishedByName = Importer, PublishedAt = now,
        };
        // Referral fees of students who started before the backend took over were paid from the spreadsheet.
        order.ReferralFeePaid = order.ReferralFee != null && start != null && start < new DateTime(today.Year, today.Month, 1);
        context.StudentApplications.Add(order);
        orders[number] = order;
        if (number != original)
        {
          context.ImportedIssues.Add(new ImportedIssue
          {
            Id = Guid.NewGuid(), Sheet = "学生利润总表", Reference = number, StudentName = Limit(XlsxReader.Cell(row, 1), 120), IssueType = "订单号重复",
            Suggestion = $"表里两张订单都用了 {original}；这张导入为 {number}，流水都挂在 {original} 上。请核对后改正订单号或合并。",
            Status = "待确认", StudentApplicationId = order.Id, ImportedAt = now,
          });
          Count("重复订单号");
        }
        Count("线下订单");
      }

      // Online orders.
      var online = new Dictionary<string, OnlineOrder>();
      foreach (var row in _online)
      {
        var number = XlsxReader.Cell(row, 0)!;
        var profile = Profile(XlsxReader.Cell(row, 1)) ?? Profile($"{XlsxReader.Cell(row, 1) ?? "未填姓名"}");
        if (profile == null)
        {
          var name = XlsxReader.Cell(row, 1) ?? number;
          profile = new StudentProfile
          {
            Id = Guid.NewGuid(), PassportName = name, NameKey = StudentProfilesController.NameKey(name) is { Length: > 0 } k ? k : number, ChineseName = name,
            Note = "财务总表导入（多人线上订单）", CreatedByName = Importer, CreatedAt = now, LastUpdated = now,
          };
          context.StudentProfiles.Add(profile);
          Count("学生档案");
        }
        var mains = Names(XlsxReader.Cell(row, 2));
        var assistants = Names(XlsxReader.Cell(row, 3));
        var main = mains.FirstOrDefault();
        var assistant = assistants.FirstOrDefault();
        var shares = new List<CommissionSplitDTO>();
        if (mains.Count > 1)
        {
          var each = Math.Round(100m / mains.Count, 2);
          shares.AddRange(mains.Select(n => Employee(n)).Where(id => id != null).Select(id => new CommissionSplitDTO { UserId = id!, Percent = each }));
          if (shares.Count > 0) shares[0].Percent += 100 - shares.Sum(x => x.Percent);
        }
        else if (string.Equals(main, "Jenny", StringComparison.OrdinalIgnoreCase) && Employee(assistant) is string owner)
        {
          shares.Add(new CommissionSplitDTO { UserId = owner, Percent = 100 }); // "助理顾问（Jenny主顾问时为提成归属）"
        }
        var partner = (XlsxReader.Cell(row, 4) ?? "思达启航").Trim();
        partner = partner.Contains("11", StringComparison.Ordinal) ? "11 Talk" : partner.Contains("CPILS", StringComparison.OrdinalIgnoreCase) ? "CPILS" : "思达启航";
        var package = XlsxReader.Cell(row, 5) ?? "线上课程";
        var start = XlsxReader.Date(row, 12);
        var months = (int)(XlsxReader.Number(row, 7) ?? 1);
        var validity = Regex.Match(XlsxReader.Cell(row, 13) ?? "", @"有效期\s*(\d+)\s*个月");
        var note = XlsxReader.Cell(row, 23);
        var order = new OnlineOrder
        {
          Id = Guid.NewGuid(), OrderNumber = number, StudentProfileId = profile.Id, Partner = partner, PackageName = Limit(package, 100)!,
          CourseType = partner == "11 Talk" ? (package.Contains("自由") ? "自由预约" : package.Contains("固定") ? "固定课程" : null) : null,
          LessonMinutes = (int)(XlsxReader.Number(row, 6) ?? 25), Months = Math.Max(1, months), LessonsPerMonth = (int)(XlsxReader.Number(row, 8) ?? 0),
          LessonsPurchased = (int)(XlsxReader.Number(row, 9) ?? 0), BonusLessons = (int)(XlsxReader.Number(row, 10) ?? 0),
          EnrollmentDate = XlsxReader.Date(row, 25) ?? start ?? today, StartDate = start,
          ExpiryDate = start == null ? null : start.Value.AddMonths(validity.Success ? int.Parse(validity.Groups[1].Value) : Math.Max(1, months)).AddDays(-1),
          DealAmount = XlsxReader.Number(row, 14) ?? 0, Status = "进行中", AccountOpened = start != null && start <= today,
          AccountOpenedAt = start != null && start <= today ? now : null, ConsultantUserId = Employee(main), AssistantUserId = mains.Count > 1 ? null : Employee(assistant),
          IsAgency = (package + note).Contains("优启思达"), CommissionSplitsJson = shares.Count == 0 ? null : JsonSerializer.Serialize(shares, new JsonSerializerOptions(JsonSerializerDefaults.Web)),
          Note = Limit(note, 1000), CreatedByName = Importer, CreatedAt = now, LastUpdated = now,
        };
        context.OnlineOrders.Add(order);
        online[number] = order;
        Count("线上订单");
      }

      // Ledger rows, with the payments and school payments they record.
      foreach (var row in _ledger)
      {
        var number = XlsxReader.Cell(row, 0)!;
        // A joint order lists several numbers in one cell ("LX-0012、LX-0013") or names its order only in the note:
        // the row goes to the first order number found there.
        var orderNumber = XlsxReader.Cell(row, 2)?.Trim();
        if (orderNumber == null || (!orders.ContainsKey(orderNumber) && !online.ContainsKey(orderNumber)))
        {
          orderNumber = OrderNumber.Matches($"{orderNumber} {XlsxReader.Cell(row, 10)}").Select(m => m.Value)
            .FirstOrDefault(n => orders.ContainsKey(n) || online.ContainsKey(n)) ?? orderNumber;
        }
        var offlineOrder = orderNumber != null ? orders.GetValueOrDefault(orderNumber) : null;
        var onlineOrder = orderNumber != null ? online.GetValueOrDefault(orderNumber) : null;
        var type = XlsxReader.Cell(row, 5) ?? "调整";
        var stage = XlsxReader.Cell(row, 6) ?? "";
        var amount = XlsxReader.Number(row, 7) ?? 0;
        var date = XlsxReader.Date(row, 1);
        var account = Account(XlsxReader.Cell(row, 8));
        var placeholder = account == null || account.StartsWith("待补") ? null : account;
        var fallback = offlineOrder?.EnrollmentDate ?? offlineOrder?.StartDate ?? onlineOrder?.EnrollmentDate ?? today;
        var ledger = new LedgerEntry
        {
          Id = Guid.NewGuid(), Number = number, Date = (date ?? fallback).Date, StudentApplicationId = offlineOrder?.Id, OnlineOrderId = onlineOrder?.Id,
          BusinessType = XlsxReader.Cell(row, 4) switch { "线下" => "线下游学", "线上" => "线上课程", { } other => other, null => "其他" },
          EntryType = type == "顾问付款" ? "顾问工资付款" : type, Stage = Limit(stage, 50), Amount = amount, CurrencyCode = "CNY", CnyAmount = amount, Rate = 1,
          Account = Limit(account, 150), Counterparty = Limit(XlsxReader.Cell(row, 9), 150),
          Note = Limit((date == null ? DateMissing : "") + (XlsxReader.Cell(row, 10) ?? ""), 500), CreatedByName = Importer, CreatedAt = now,
        };
        if (type == "学生收款" && offlineOrder != null)
        {
          var payment = new StudentPayment
          {
            Id = Guid.NewGuid(), StudentApplicationId = offlineOrder.Id, PayerName = Limit(XlsxReader.Cell(row, 9) ?? offlineOrder.StudentFirstName, 100)!,
            PaymentType = stage.Contains("定金") ? "定金" : stage.Contains("尾款") ? "尾款" : "学费/住宿费", Amount = amount, CurrencyCode = "CNY", PaidAt = ledger.Date,
            PaymentMethod = Method(account), ReceivingAccount = Limit(placeholder, 150), Note = Limit($"{number} {stage}", 500), ReviewStatus = "Confirmed",
            SubmittedByName = Importer, SubmittedAt = now, ReviewedByName = Importer, ReviewedAt = now, OriginalFileName = "无凭证（财务总表导入）",
            StoredFileName = "", FilePath = "", ContentType = "application/octet-stream", IsVisibleToStudent = false, CreatedAt = now, LastUpdated = now,
          };
          context.StudentPayments.Add(payment);
          ledger.StudentPaymentId = payment.Id;
          Count("学生收款");
        }
        else if (type == "学生收款" && onlineOrder != null)
        {
          var payment = new OnlineOrderPayment
          {
            Id = Guid.NewGuid(), OnlineOrderId = onlineOrder.Id, PayerName = Limit(XlsxReader.Cell(row, 9) ?? XlsxReader.Cell(row, 3) ?? "学生", 100)!,
            Stage = stage.Contains("定金") ? "定金" : stage.Contains("尾款") ? "尾款" : "全款", Amount = amount, CurrencyCode = "CNY", PaidAt = ledger.Date,
            ReceivingAccount = Limit(placeholder, 150), Note = number, ReviewStatus = "Confirmed", SubmittedByName = Importer, SubmittedAt = now,
            ReviewedByName = Importer, ReviewedAt = now, OriginalFileName = "无凭证（财务总表导入）", FilePath = "", ContentType = "application/octet-stream",
          };
          context.OnlineOrderPayments.Add(payment);
          ledger.OnlineOrderPaymentId = payment.Id;
          Count("线上收款");
        }
        else if (type == "学校付款" && offlineOrder != null)
        {
          var estimate = Regex.IsMatch(stage + account, "暂估|估算|待补");
          var school = new SchoolPayment
          {
            Id = Guid.NewGuid(), StudentApplicationId = offlineOrder.Id, Date = ledger.Date,
            Stage = stage.Contains("定金") || stage.Contains("部分") ? "定金" : stage.Contains("尾款") ? "尾款" : "全款",
            Amount = amount, CurrencyCode = "CNY", CnyEstimate = amount, CnyActual = estimate ? null : amount, Account = Limit(placeholder, 150),
            Note = Limit($"{number} {stage}", 500), LedgerEntryId = ledger.Id, CreatedByName = Importer, CreatedAt = now,
          };
          context.SchoolPayments.Add(school);
          ledger.SchoolPaymentId = school.Id;
          ledger.IsEstimate = estimate;
          Count("学校付款");
        }
        context.LedgerEntries.Add(ledger);
        Count("收付款流水");
      }

      // Balances.
      foreach (var row in _balances)
      {
        var kindText = XlsxReader.Cell(row, 1) ?? "";
        var kind = kindText.Contains("借款") ? "员工借款" : kindText.Contains("个人") ? "个人代付余额" : kindText.Contains("待结算") ? "待结算佣金"
          : kindText.Contains("在校佣金") ? "在校佣金" : "学校可抵扣余额";
        var currency = (XlsxReader.Cell(row, 4) ?? "").Trim().ToUpperInvariant();
        var known = currency is "USD" or "PHP" or "CNY" or "EUR" or "GBP" or "SGD" or "MYR";
        var original = XlsxReader.Number(row, 5) ?? 0;
        var used = XlsxReader.Number(row, 6) ?? 0;
        var statusText = XlsxReader.Cell(row, 8) ?? "";
        var balance = new FinanceBalance
        {
          Id = Guid.NewGuid(), Number = XlsxReader.Cell(row, 0)!, Kind = kind, Holder = Limit(XlsxReader.Cell(row, 2) ?? "待确认", 150)!,
          StudentApplicationId = OrderNumber.Match(XlsxReader.Cell(row, 3) ?? "") is { Success: true } m ? orders.GetValueOrDefault(m.Value)?.Id : null,
          CurrencyCode = known ? currency : "CNY", OriginalAmount = known ? original : 0, Date = XlsxReader.Date(row, 10) ?? today,
          Closed = statusText.Contains("已用完") || (statusText.Contains("已抵扣") && original - used <= 0),
          Note = Limit(string.Join("；", new[] { kindText, XlsxReader.Cell(row, 3), known ? null : "金额和币种待确认", XlsxReader.Cell(row, 9), XlsxReader.Cell(row, 11) }
            .Where(x => !string.IsNullOrWhiteSpace(x))), 500),
          CreatedByName = Importer, CreatedAt = now,
        };
        context.FinanceBalances.Add(balance);
        if (known && used > 0)
        {
          context.FinanceBalanceUses.Add(new FinanceBalanceUse
          {
            Id = Guid.NewGuid(), FinanceBalanceId = balance.Id, Date = balance.Date, Amount = Math.Min(used, original),
            Note = Limit($"财务总表已使用：{XlsxReader.Cell(row, 9)}", 500), CreatedByName = Importer, CreatedAt = now,
          });
        }
        Count("余额");
      }

      // Open items of 问题明细.
      foreach (var row in _issues.Where(r => !IsResolved(XlsxReader.Cell(r, 6))))
      {
        var reference = string.Join(" ", new[] { XlsxReader.Cell(row, 1), XlsxReader.Cell(row, 9), XlsxReader.Cell(row, 10) });
        var match = OrderNumber.Match(reference);
        context.ImportedIssues.Add(new ImportedIssue
        {
          Id = Guid.NewGuid(), Sheet = Limit(XlsxReader.Cell(row, 0), 80), Reference = Limit(XlsxReader.Cell(row, 1), 120), StudentName = Limit(XlsxReader.Cell(row, 2), 120),
          IssueType = Limit(XlsxReader.Cell(row, 3), 80)!, OriginalValue = Limit(XlsxReader.Cell(row, 4), 500), Suggestion = Limit(XlsxReader.Cell(row, 5), 1000),
          Status = Limit(XlsxReader.Cell(row, 6), 80), AffectsProfit = Limit(XlsxReader.Cell(row, 7), 40),
          Note = Limit(string.Join("；", new[] { XlsxReader.Cell(row, 8), XlsxReader.Cell(row, 9), XlsxReader.Cell(row, 10) }.Where(x => !string.IsNullOrWhiteSpace(x))), 1000),
          StudentApplicationId = match.Success ? orders.GetValueOrDefault(match.Value)?.Id : null,
          OnlineOrderId = match.Success ? online.GetValueOrDefault(match.Value)?.Id : null, ImportedAt = now,
        });
        Count("未解决的问题");
      }

      await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
      await context.SaveChangesAsync(cancellationToken);
      await transaction.CommitAsync(cancellationToken);
      return counts;
    }

    private static string Method(string? account) =>
      account == null ? "其他" : account.Contains("微信") ? "微信支付" : account.Contains("支付宝") ? "支付宝"
        : account.Contains("对公") ? "对公账户" : Regex.IsMatch(account, "银行|建设|民生") ? "银行转账" : "其他";

    private static string? Limit(string? value, int max) =>
      string.IsNullOrWhiteSpace(value) ? null : value.Trim().Length <= max ? value.Trim() : value.Trim()[..max];
  }
}
