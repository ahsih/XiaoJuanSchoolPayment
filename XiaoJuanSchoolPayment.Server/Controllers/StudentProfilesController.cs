using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Student records, one per person (finance phase 1). 管理 and Admin see all; a 顾问 or 助理顾问 sees the students they created or
  /// whose orders they can see, because phone, passport name and birth date are only for the student's own 顾问 and 管理.
  /// Saving refuses a second record with the same passport name and phone, and asks for confirmation on the same passport name.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin,Manager,Staff")]
  [Route("student-profiles")]
  public class StudentProfilesController : ControllerBase
  {
    private const string LogProfile = "StudentProfile";
    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;

    public StudentProfilesController(AppDbContext context, UserManager<SchoolUser> userManager)
    {
      _context = context;
      _userManager = userManager;
    }

    [HttpGet]
    public async Task<ActionResult<IList<StudentProfileDTO>>> GetAll([FromQuery] string? search, CancellationToken cancellationToken)
    {
      var query = await VisibleProfilesAsync();
      var term = search?.Trim();
      if (!string.IsNullOrEmpty(term))
      {
        var key = NameKey(term);
        query = query.Where(x => x.NameKey.Contains(key) || (x.ChineseName != null && x.ChineseName.Contains(term))
          || (x.Phone != null && x.Phone.Contains(term)));
      }
      var profiles = await query.OrderByDescending(x => x.LastUpdated).Take(200).AsNoTracking().ToListAsync(cancellationToken);
      return Ok(await ToDtosAsync(profiles, cancellationToken));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<StudentProfileDTO>> Get(Guid id, CancellationToken cancellationToken)
    {
      var profile = await (await VisibleProfilesAsync()).AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (profile == null) return NotFound();
      return Ok((await ToDtosAsync(new[] { profile }, cancellationToken))[0]);
    }

    [HttpPost]
    public async Task<ActionResult<StudentProfileDTO>> Create([FromBody] SaveStudentProfileDTO request, CancellationToken cancellationToken)
    {
      var now = DateTime.UtcNow;
      var userId = await CurrentUserIdAsync();
      var profile = new StudentProfile
      {
        Id = Guid.NewGuid(),
        PassportName = "",
        NameKey = "",
        CreatedByUserId = userId,
        CreatedByName = await CurrentUserNameAsync(userId),
        CreatedAt = now,
        LastUpdated = now,
      };
      var error = await ApplyAsync(profile, request, cancellationToken);
      if (error != null) return error;

      _context.StudentProfiles.Add(profile);
      new ChangeLog(_context, User).Field(LogProfile, profile.Id.ToString(), null, "建立学生档案", null, DisplayName(profile));
      // A friend who scanned a referral code and left this phone number gets that referrer (推荐分享, user decision 2026-12-01).
      if (await Services.Referrals.ReferralAttribution.LinkByPhoneAsync(_context, profile, profile.CreatedByName ?? "顾问", cancellationToken))
      {
        new ChangeLog(_context, User).Field(LogProfile, profile.Id.ToString(), null, "推荐人（扫码时留的手机号）", null, profile.ReferrerProfileId?.ToString());
      }
      await _context.SaveChangesAsync(cancellationToken);
      return Ok((await ToDtosAsync(new[] { profile }, cancellationToken))[0]);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<StudentProfileDTO>> Update(Guid id, [FromBody] SaveStudentProfileDTO request, CancellationToken cancellationToken)
    {
      var profile = await (await VisibleProfilesAsync()).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (profile == null) return NotFound();
      var before = Logged(profile);
      var error = await ApplyAsync(profile, request, cancellationToken);
      if (error != null) return error;
      profile.LastUpdated = DateTime.UtcNow;

      var after = Logged(profile);
      var log = new ChangeLog(_context, User);
      foreach (var (field, oldValue) in before) log.Field(LogProfile, profile.Id.ToString(), null, field, oldValue, after[field]);
      await _context.SaveChangesAsync(cancellationToken);
      return Ok((await ToDtosAsync(new[] { profile }, cancellationToken))[0]);
    }

    private async Task<ActionResult?> ApplyAsync(StudentProfile profile, SaveStudentProfileDTO request, CancellationToken cancellationToken)
    {
      var passportName = Clean(request.PassportName);
      if (passportName == null) return BadRequest("请填写护照姓名（拼音）。");
      var key = NameKey(passportName);
      if (key.Length == 0) return BadRequest("请填写护照姓名（拼音）。");
      var phone = Clean(request.Phone);
      if (phone == null) return BadRequest("请填写手机号，用来区分同名学生。");
      var today = DateTime.UtcNow.AddHours(8).Date;
      if (request.BirthDate?.Date > today) return BadRequest("生日不能晚于今天。");
      var age = Age(request.BirthDate, today);
      if (age is < 18 && (Clean(request.GuardianName) == null || Clean(request.GuardianPhone) == null))
      {
        return BadRequest("学生未满 18 岁，请填写监护人姓名和电话。");
      }
      if (request.Gender != null && !string.IsNullOrWhiteSpace(request.Gender) && request.Gender.Trim() is not ("男" or "女"))
      {
        return BadRequest("性别只能选男或女。");
      }
      if (request.ReferrerProfileId is Guid referrerId)
      {
        if (referrerId == profile.Id) return BadRequest("推荐人不能是学生本人。");
        if (!await _context.StudentProfiles.AnyAsync(x => x.Id == referrerId, cancellationToken)) return BadRequest("找不到所选推荐人。");
      }

      // Duplicates (finance requirement: one record per person, found by passport name plus phone).
      var digits = Digits(phone);
      var sameName = await _context.StudentProfiles.AsNoTracking()
        .Where(x => x.NameKey == key && x.Id != profile.Id).ToListAsync(cancellationToken);
      var duplicate = sameName.FirstOrDefault(x => Digits(x.Phone) == digits);
      if (duplicate != null)
      {
        var visible = await (await VisibleProfilesAsync()).AnyAsync(x => x.Id == duplicate.Id, cancellationToken);
        return Conflict(new
        {
          code = "duplicate",
          profileId = visible ? duplicate.Id : (Guid?)null,
          message = visible
            ? $"已有这个学生的档案（{DisplayName(duplicate)}），请直接选用。"
            : "这个学生已有档案，属于其他顾问的学生。请联系管理关联，不要重复建档。",
        });
      }
      if (sameName.Count > 0 && !request.ConfirmSameName && profile.NameKey != key)
      {
        var tails = string.Join("、", sameName.Select(x => PhoneTail(x.Phone)));
        return Conflict(new
        {
          code = "same-name",
          message = $"已有 {sameName.Count} 个同名学生档案（手机尾号 {tails}）。确认是不同的人再保存。",
        });
      }

      profile.ChineseName = Clean(request.ChineseName);
      profile.PassportName = passportName.ToUpperInvariant();
      profile.NameKey = key;
      profile.Gender = Clean(request.Gender);
      profile.BirthDate = request.BirthDate?.Date;
      profile.Phone = phone;
      profile.Email = Clean(request.Email)?.ToLowerInvariant();
      profile.WeChat = Clean(request.WeChat);
      profile.EmergencyContactName = Clean(request.EmergencyContactName);
      profile.EmergencyContactPhone = Clean(request.EmergencyContactPhone);
      profile.GuardianName = Clean(request.GuardianName);
      profile.GuardianPhone = Clean(request.GuardianPhone);
      profile.ReferrerProfileId = request.ReferrerProfileId;
      var feeMode = Clean(request.ReferralFeeMode);
      var feePercent = request.ReferralFeePercent is decimal percent ? decimal.Round(percent, 2) : (decimal?)null;
      var feeError = ReferralFees.Validate(feeMode, request.ReferralFeeAmount, feePercent);
      if (feeError != null) return BadRequest(feeError);
      var newFee = request.ReferralFeeAmount is decimal fee ? decimal.Round(fee, 2) : (decimal?)null;
      // 推荐费 rules are set by 主顾问, 管理 and the owner (user decision 2026-12-02); a 助理顾问 keeps what is there.
      if ((newFee != profile.ReferralFeeAmount || feeMode != profile.ReferralFeeMode || feePercent != profile.ReferralFeePercent) &&
          !User.IsInRole("Admin") && !User.IsInRole("Manager"))
      {
        var me = await CurrentUserIdAsync();
        var user = me == null ? null : await _userManager.FindByIdAsync(me);
        if (user == null || user.IsAssistantConsultant) return BadRequest("推荐费只能由主顾问、管理或老板设置。");
      }
      profile.ReferralFeeAmount = newFee;
      profile.ReferralFeeMode = feeMode;
      profile.ReferralFeePercent = feePercent;
      profile.PassportNumber = Clean(request.PassportNumber)?.ToUpperInvariant();
      profile.PassportExpiry = request.PassportExpiry?.Date;
      profile.Note = Clean(request.Note);
      return null;
    }

    private async Task<IQueryable<StudentProfile>> VisibleProfilesAsync()
    {
      IQueryable<StudentProfile> query = _context.StudentProfiles;
      if (User.IsInRole("Admin") || User.IsInRole("Manager")) return query;
      var userId = await CurrentUserIdAsync() ?? "";
      return query.Where(StudentOwnership.ProfileVisibleTo(_context.StudentApplications, _context.OnlineOrders, userId));
    }

    private async Task<IList<StudentProfileDTO>> ToDtosAsync(IEnumerable<StudentProfile> profiles, CancellationToken cancellationToken)
    {
      var list = profiles.ToList();
      var ids = list.Select(x => x.Id).ToList();
      var referrerIds = list.Where(x => x.ReferrerProfileId != null).Select(x => x.ReferrerProfileId!.Value).Distinct().ToList();
      var referrers = await _context.StudentProfiles.AsNoTracking().Where(x => referrerIds.Contains(x.Id))
        .ToDictionaryAsync(x => x.Id, cancellationToken);
      var orderQuery = _context.StudentApplications.AsNoTracking().Where(x => x.StudentProfileId != null && ids.Contains(x.StudentProfileId.Value));
      if (!User.IsInRole("Admin") && !User.IsInRole("Manager")) orderQuery = orderQuery.Where(StudentOwnership.VisibleTo(await CurrentUserIdAsync() ?? ""));
      var orders = (await orderQuery
        .Select(x => new { x.Id, x.StudentProfileId, x.OrderNumber, SchoolName = x.School!.Name, x.StartDate, x.Status, x.CreatedAt })
        .ToListAsync(cancellationToken))
        .Select(x => new { x.Id, x.StudentProfileId, x.OrderNumber, x.SchoolName, x.StartDate, x.Status, x.CreatedAt, Online = false })
        .ToList();
      var onlineQuery = _context.OnlineOrders.AsNoTracking().Where(x => ids.Contains(x.StudentProfileId));
      if (!User.IsInRole("Admin") && !User.IsInRole("Manager")) onlineQuery = onlineQuery.Where(StudentOwnership.OnlineVisibleTo(await CurrentUserIdAsync() ?? ""));
      orders.AddRange((await onlineQuery
        .Select(x => new { x.Id, x.StudentProfileId, x.OrderNumber, x.Partner, x.PackageName, x.StartDate, x.Status, x.CreatedAt })
        .ToListAsync(cancellationToken))
        .Select(x => new { x.Id, StudentProfileId = (Guid?)x.StudentProfileId, OrderNumber = (string?)x.OrderNumber,
          SchoolName = $"线上 · {x.Partner} · {x.PackageName}", x.StartDate, x.Status, x.CreatedAt, Online = true }));
      var today = DateTime.UtcNow.AddHours(8).Date;

      return list.Select(profile => new StudentProfileDTO
      {
        Id = profile.Id,
        ChineseName = profile.ChineseName,
        PassportName = profile.PassportName,
        Gender = profile.Gender,
        BirthDate = profile.BirthDate,
        Age = Age(profile.BirthDate, today),
        Phone = profile.Phone,
        Email = profile.Email,
        WeChat = profile.WeChat,
        EmergencyContactName = profile.EmergencyContactName,
        EmergencyContactPhone = profile.EmergencyContactPhone,
        GuardianName = profile.GuardianName,
        GuardianPhone = profile.GuardianPhone,
        ReferrerProfileId = profile.ReferrerProfileId,
        ReferrerName = profile.ReferrerProfileId is Guid referrerId && referrers.TryGetValue(referrerId, out var referrer) ? DisplayName(referrer) : null,
        ReferralFeeAmount = profile.ReferralFeeAmount,
        ReferralFeeMode = profile.ReferralFeeMode,
        ReferralFeePercent = profile.ReferralFeePercent,
        PassportNumber = profile.PassportNumber,
        PassportExpiry = profile.PassportExpiry,
        Note = profile.Note,
        CreatedByName = profile.CreatedByName,
        CreatedAt = DateTime.SpecifyKind(profile.CreatedAt, DateTimeKind.Utc),
        LastUpdated = DateTime.SpecifyKind(profile.LastUpdated, DateTimeKind.Utc),
        Orders = orders.Where(order => order.StudentProfileId == profile.Id).OrderByDescending(order => order.StartDate ?? order.CreatedAt)
          .Select(order => new StudentProfileOrderDTO
          {
            Id = order.Id,
            OrderNumber = order.OrderNumber,
            SchoolName = order.SchoolName,
            StartDate = order.StartDate,
            Status = order.Status,
            Online = order.Online,
          }).ToList(),
      }).ToList();
    }

    private static Dictionary<string, string?> Logged(StudentProfile profile) => new()
    {
      ["中文姓名"] = profile.ChineseName,
      ["护照姓名"] = profile.PassportName,
      ["性别"] = profile.Gender,
      ["生日"] = ChangeLog.Date(profile.BirthDate),
      ["手机号"] = profile.Phone,
      ["邮箱"] = profile.Email,
      ["监护人"] = $"{profile.GuardianName} {profile.GuardianPhone}".Trim(),
      ["紧急联系人"] = $"{profile.EmergencyContactName} {profile.EmergencyContactPhone}".Trim(),
      ["固定推荐费"] = profile.ReferralFeeAmount is decimal fee ? ChangeLog.Money(fee, "CNY") : null,
    };

    public static string DisplayName(StudentProfile profile) =>
      string.IsNullOrWhiteSpace(profile.ChineseName) ? profile.PassportName : $"{profile.ChineseName} {profile.PassportName}";

    public static string NameKey(string value) =>
      new string(value.Where(char.IsLetterOrDigit).ToArray()).ToUpperInvariant();

    private static string Digits(string? value) => new((value ?? "").Where(char.IsDigit).ToArray());

    private static string PhoneTail(string? phone)
    {
      var digits = Digits(phone);
      return digits.Length <= 4 ? (digits.Length == 0 ? "未填" : digits) : digits[^4..];
    }

    private static int? Age(DateTime? birthDate, DateTime today)
    {
      if (birthDate is not DateTime birth) return null;
      var age = today.Year - birth.Year;
      if (birth.Date > today.AddYears(-age)) age--;
      return age;
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private async Task<string?> CurrentUserIdAsync()
    {
      var id = User.FindFirstValue(ClaimTypes.NameIdentifier);
      if (!string.IsNullOrWhiteSpace(id)) return id;
      var email = User.FindFirstValue(ClaimTypes.Email);
      return string.IsNullOrWhiteSpace(email) ? null : (await _userManager.FindByEmailAsync(email))?.Id;
    }

    private async Task<string?> CurrentUserNameAsync(string? userId)
    {
      var user = userId == null ? null : await _userManager.FindByIdAsync(userId);
      var name = user == null ? null : $"{user.FirstName} {user.LastName}".Trim();
      return string.IsNullOrWhiteSpace(name) ? User.Identity?.Name : name;
    }
  }
}
