using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Interface;

namespace XiaoJuanSchoolPayment.Server.Services
{
  public class StaffPermissionService : IStaffPermissionService
  {
    public const string ClaimType = "SchoolPermission";
    private readonly AppDbContext _context;
    private readonly UserManager<SchoolUser> _userManager;
    private readonly Notifications.EmployeeNotifier _notifier;

    public StaffPermissionService(AppDbContext context, UserManager<SchoolUser> userManager, Notifications.EmployeeNotifier notifier)
    {
      _context = context;
      _userManager = userManager;
      _notifier = notifier;
    }

    public async Task<bool> HasAsync(ClaimsPrincipal user, Guid schoolId, string scope, CancellationToken cancellationToken)
    {
      if (!StaffPermissionScopes.All.Contains(scope, StringComparer.Ordinal)) return false;
      if (user.IsInRole("Admin") || user.IsInRole("Manager") || user.IsInRole("Staff"))
      {
        return await _context.Schools.AsNoTracking().AnyAsync(school => school.Id == schoolId, cancellationToken);
      }
      var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
      if (string.IsNullOrWhiteSpace(userId)) return false;
      var value = ClaimValue(schoolId, scope);
      return await _context.UserClaims.AsNoTracking().AnyAsync(
        claim => claim.UserId == userId && claim.ClaimType == ClaimType && claim.ClaimValue == value,
        cancellationToken);
    }

    public async Task<IList<Guid>> GetSchoolIdsAsync(ClaimsPrincipal user, string scope, CancellationToken cancellationToken)
    {
      if (!StaffPermissionScopes.All.Contains(scope, StringComparer.Ordinal)) return [];
      if (user.IsInRole("Admin") || user.IsInRole("Manager") || user.IsInRole("Staff"))
      {
        return await _context.Schools.AsNoTracking().Select(school => school.Id).ToListAsync(cancellationToken);
      }
      var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
      if (string.IsNullOrWhiteSpace(userId)) return [];
      var suffix = $":{scope}";
      var values = await _context.UserClaims.AsNoTracking()
        .Where(claim => claim.UserId == userId && claim.ClaimType == ClaimType && claim.ClaimValue != null && claim.ClaimValue.EndsWith(suffix))
        .Select(claim => claim.ClaimValue!).ToListAsync(cancellationToken);
      return values.Select(ParseSchoolId).Where(id => id.HasValue).Select(id => id!.Value).Distinct().ToList();
    }

    public async Task<IList<StaffPermissionUserDTO>> GetStaffAsync(CancellationToken cancellationToken)
    {
      var employeeRoles = await _context.Roles.AsNoTracking()
        .Where(role => role.Name == "Staff" || role.Name == "Manager")
        .Select(role => new { role.Id, role.Name })
        .ToListAsync(cancellationToken);
      if (employeeRoles.Count == 0) return [];

      var roleIds = employeeRoles.Select(role => role.Id).ToList();
      var roleLinks = await _context.UserRoles.AsNoTracking()
        .Where(link => roleIds.Contains(link.RoleId))
        .ToListAsync(cancellationToken);
      var userIds = roleLinks.Select(link => link.UserId).Distinct().ToList();
      var users = await _context.Users.AsNoTracking().Where(user => userIds.Contains(user.Id)).OrderBy(user => user.FirstName).ThenBy(user => user.LastName).ToListAsync(cancellationToken);
      var managerRoleId = employeeRoles.FirstOrDefault(role => role.Name == "Manager")?.Id;
      var result = new List<StaffPermissionUserDTO>();
      foreach (var user in users)
      {
        var employeeType = managerRoleId != null && roleLinks.Any(link => link.UserId == user.Id && link.RoleId == managerRoleId)
          ? "Manager"
          : user.IsAssistantConsultant ? "Assistant" : "Consultant";
        result.Add(await BuildUserAsync(user, employeeType, cancellationToken));
      }
      return result;
    }

    /// <summary>
    /// School page changes (user decision 2026-12-02): 助理顾问 only submit; 主顾问 (Staff who are not 助理顾问), 管理 and the
    /// owner review and publish, as the school library already does. Read from the database on every call, so a changed
    /// employee type or a deactivated account counts at once.
    /// </summary>
    public async Task<bool> CanReviewSchoolContentAsync(ClaimsPrincipal principal, CancellationToken cancellationToken)
    {
      if (principal.IsInRole("Admin") || principal.IsInRole("Manager")) return true;
      if (!principal.IsInRole("Staff")) return false;
      var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
      if (string.IsNullOrWhiteSpace(userId)) return false;
      return await _context.Users.AsNoTracking().AnyAsync(
        user => user.Id == userId && !user.IsAssistantConsultant && user.DeactivatedAt == null,
        cancellationToken);
    }

    public async Task<StaffPermissionUserDTO?> GetMineAsync(ClaimsPrincipal principal, CancellationToken cancellationToken)
    {
      var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
      if (string.IsNullOrWhiteSpace(userId)) return null;
      var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(item => item.Id == userId, cancellationToken);
      if (user == null) return null;
      if (principal.IsInRole("Admin") || principal.IsInRole("Manager") || principal.IsInRole("Staff"))
      {
        var employeeType = principal.IsInRole("Admin") || principal.IsInRole("Manager") ? "Manager" : user.IsAssistantConsultant ? "Assistant" : "Consultant";
        return await BuildUserAsync(user, employeeType, cancellationToken);
      }
      return null;
    }

    public async Task<StaffPermissionUserDTO?> UpdateAsync(string userId, IList<StaffSchoolPermissionDTO> schools, CancellationToken cancellationToken)
    {
      var user = await _userManager.FindByIdAsync(userId);
      if (user == null || !await _userManager.IsInRoleAsync(user, "Staff")) return null;
      var knownSchoolIds = await _context.Schools.AsNoTracking().Select(school => school.Id).ToHashSetAsync(cancellationToken);
      var claims = (await _userManager.GetClaimsAsync(user)).Where(claim => claim.Type == ClaimType).ToList();
      if (claims.Count > 0)
      {
        var removeResult = await _userManager.RemoveClaimsAsync(user, claims);
        if (!removeResult.Succeeded) throw new InvalidOperationException(string.Join("; ", removeResult.Errors.Select(error => error.Description)));
      }
      var newClaims = schools.Where(school => knownSchoolIds.Contains(school.SchoolId)).SelectMany(ToClaims).DistinctBy(claim => claim.Value).ToList();
      if (newClaims.Count > 0)
      {
        var addResult = await _userManager.AddClaimsAsync(user, newClaims);
        if (!addResult.Succeeded) throw new InvalidOperationException(string.Join("; ", addResult.Errors.Select(error => error.Description)));
      }
      return await BuildUserAsync(user, "Consultant", cancellationToken);
    }

    public async Task<StaffPermissionUserDTO?> UpdateEmployeeTypeAsync(
      string userId,
      string employeeType,
      ClaimsPrincipal actor,
      CancellationToken cancellationToken)
    {
      var user = await _userManager.FindByIdAsync(userId);
      if (user == null) return null;
      var previousType = TypeName(user, await _userManager.GetRolesAsync(user));

      var isManager = string.Equals(employeeType, "Manager", StringComparison.OrdinalIgnoreCase);
      var isAssistant = string.Equals(employeeType, "Assistant", StringComparison.OrdinalIgnoreCase);
      var isConsultant = string.Equals(employeeType, "Consultant", StringComparison.OrdinalIgnoreCase);
      if (!isManager && !isConsultant && !isAssistant) throw new ArgumentException("员工类型只能选择顾问、助理顾问或管理。");

      var currentRoles = await _userManager.GetRolesAsync(user);
      // 管理 manages employees too (user decision 2026-12-02); the owner account is never changed here.
      if (currentRoles.Contains("Admin")) throw new ArgumentException("老板账号不能在这里修改。");
      if (!currentRoles.Contains("Staff") && !currentRoles.Contains("Manager")) return null;

      var desiredRole = isManager ? "Manager" : "Staff";
      var otherRole = isManager ? "Staff" : "Manager";
      var rolesChanged = false;
      if (currentRoles.Contains(otherRole))
      {
        var removeResult = await _userManager.RemoveFromRoleAsync(user, otherRole);
        if (!removeResult.Succeeded) throw new InvalidOperationException(string.Join("; ", removeResult.Errors.Select(error => error.Description)));
        rolesChanged = true;
      }
      if (!currentRoles.Contains(desiredRole))
      {
        var addResult = await _userManager.AddToRoleAsync(user, desiredRole);
        if (!addResult.Succeeded) throw new InvalidOperationException(string.Join("; ", addResult.Errors.Select(error => error.Description)));
        rolesChanged = true;
      }
      if (user.IsAssistantConsultant != isAssistant)
      {
        user.IsAssistantConsultant = isAssistant;
        var updateResult = await _userManager.UpdateAsync(user);
        if (!updateResult.Succeeded) throw new InvalidOperationException(string.Join("; ", updateResult.Errors.Select(error => error.Description)));
      }
      if (rolesChanged)
      {
        // Role claims live in the JWT; rotating the stamp revokes tokens that still carry the old role.
        await _userManager.UpdateSecurityStampAsync(user);
      }

      var newType = isManager ? "Manager" : isAssistant ? "Assistant" : "Consultant";
      new ChangeLog(_context, actor).Field("Employee", user.Id, null, "员工类型", TypeLabel(previousType), TypeLabel(newType));
      await _context.SaveChangesAsync(cancellationToken);
      if (previousType != newType)
      {
        _notifier.Send(Notifications.Recipients.Users(user.Id), new Notifications.Notice(Notifications.NoticeCategory.Staff, "employee-type",
          $"你的员工类型改为「{TypeLabel(newType)}」", rolesChanged ? "请重新登录，新的菜单和权限才会出现。" : null), actor);
      }
      return await BuildUserAsync(user, newType, cancellationToken);
    }

    private static string TypeLabel(string type) => type switch { "Manager" => "管理", "Assistant" => "助理顾问", _ => "顾问" };

    /// <summary>
    /// Deactivates or restores a 管理, 顾问 or 助理顾问 account (Admin or 管理, user decision 2026-12-02; Admin accounts are never
    /// deactivated here, and nobody deactivates their own account). Deactivating rotates the security stamp, so the employee's
    /// open sessions end on their next request.
    /// </summary>
    /// <summary>
    /// The owner opens or closes an employee's money rights (user decision 2026-12-03). A 助理顾问 cannot pay schools, because
    /// they never see school payments. Each change is logged.
    /// </summary>
    public async Task<StaffPermissionUserDTO?> SetMoneyRightsAsync(string userId, SetMoneyRightsDTO request, ClaimsPrincipal actor, CancellationToken cancellationToken)
    {
      var user = await _userManager.FindByIdAsync(userId);
      if (user == null) return null;
      var roles = await _userManager.GetRolesAsync(user);
      if (roles.Contains("Admin")) throw new ArgumentException("老板账号本来就能确认，不需要开放。");
      if (!roles.Contains("Staff") && !roles.Contains("Manager")) return null;
      var isAssistant = !roles.Contains("Manager") && user.IsAssistantConsultant;
      if (isAssistant && request.CanPaySchools) throw new ArgumentException("助理顾问看不到付学校，不能开放付学校。");

      var log = new ChangeLog(_context, actor);
      var opened = new List<string>();
      var closed = new List<string>();
      void Set(string label, bool before, bool after)
      {
        if (before != after) log.Field("Employee", user.Id, null, label, before ? "开放" : "不开放", after ? "开放" : "不开放");
        if (!before && after) opened.Add(label);
        if (before && !after) closed.Add(label);
      }
      Set("确认学生收款", user.CanConfirmReceipts, request.CanConfirmReceipts);
      Set("付学校款", user.CanPaySchools, request.CanPaySchools);
      Set("确认退款", user.CanConfirmRefunds, request.CanConfirmRefunds);
      user.CanConfirmReceipts = request.CanConfirmReceipts;
      user.CanPaySchools = request.CanPaySchools;
      user.CanConfirmRefunds = request.CanConfirmRefunds;
      var result = await _userManager.UpdateAsync(user);
      if (!result.Succeeded) throw new InvalidOperationException(string.Join("; ", result.Errors.Select(error => error.Description)));
      if (opened.Count > 0 || closed.Count > 0)
      {
        var parts = new List<string>();
        if (opened.Count > 0) parts.Add($"开放了：{string.Join("、", opened)}");
        if (closed.Count > 0) parts.Add($"收回了：{string.Join("、", closed)}");
        _notifier.Send(Notifications.Recipients.Users(user.Id), new Notifications.Notice(Notifications.NoticeCategory.Staff, "money-rights",
          $"老板{string.Join("，", parts)}", opened.Count > 0 ? "以后这些款项等你确认时，会在这里提醒你。" : null), actor);
      }
      return await BuildUserAsync(user, TypeName(user, roles), cancellationToken);
    }

    public async Task<StaffPermissionUserDTO?> SetActiveAsync(string userId, bool active, ClaimsPrincipal actor, CancellationToken cancellationToken)
    {
      var user = await _userManager.FindByIdAsync(userId);
      if (user == null) return null;
      var roles = await _userManager.GetRolesAsync(user);
      if (roles.Contains("Admin")) throw new ArgumentException("Admin 账号不能在这里停用。");
      if (!active && user.Id == actor.FindFirstValue(ClaimTypes.NameIdentifier)) throw new ArgumentException("不能停用自己的账号。");
      if (!roles.Contains("Staff") && !roles.Contains("Manager")) return null;
      if (active == (user.DeactivatedAt == null)) return await BuildUserAsync(user, TypeName(user, roles), cancellationToken);

      user.DeactivatedAt = active ? null : DateTime.UtcNow;
      user.DeactivatedBy = active ? null : actor.Identity?.Name;
      new ChangeLog(_context, actor).Field("Employee", user.Id, null, "账号状态", active ? "已停用" : "正常", active ? "正常" : "已停用");
      var result = await _userManager.UpdateAsync(user);
      if (!result.Succeeded) throw new InvalidOperationException(string.Join("; ", result.Errors.Select(error => error.Description)));
      if (!active) await _userManager.UpdateSecurityStampAsync(user);
      return await BuildUserAsync(user, TypeName(user, roles), cancellationToken);
    }

    private static string TypeName(SchoolUser user, IList<string> roles) =>
      roles.Contains("Manager") ? "Manager" : user.IsAssistantConsultant ? "Assistant" : "Consultant";

    /// <summary>Every employee account (Admin, 管理, 顾问, 助理顾问) for the student-record pickers; any employee may read it.</summary>
    public async Task<IList<EmployeeDirectoryEntryDTO>> GetDirectoryAsync(CancellationToken cancellationToken)
    {
      var roles = await _context.Roles.AsNoTracking()
        .Where(role => role.Name == "Admin" || role.Name == "Manager" || role.Name == "Staff")
        .Select(role => new { role.Id, role.Name })
        .ToListAsync(cancellationToken);
      var roleIds = roles.Select(role => role.Id).ToList();
      var links = await _context.UserRoles.AsNoTracking().Where(link => roleIds.Contains(link.RoleId)).ToListAsync(cancellationToken);
      var userIds = links.Select(link => link.UserId).Distinct().ToList();
      var users = await _context.Users.AsNoTracking().Where(user => userIds.Contains(user.Id)).ToListAsync(cancellationToken);
      string TypeOf(SchoolUser user)
      {
        var names = links.Where(link => link.UserId == user.Id).Select(link => roles.First(role => role.Id == link.RoleId).Name).ToList();
        if (names.Contains("Admin")) return "Admin";
        if (names.Contains("Manager")) return "Manager";
        return user.IsAssistantConsultant ? "Assistant" : "Consultant";
      }
      return users
        .Select(user => new EmployeeDirectoryEntryDTO { UserId = user.Id, Name = $"{user.FirstName} {user.LastName}".Trim(), EmployeeType = TypeOf(user), Active = user.DeactivatedAt == null })
        .OrderBy(entry => entry.EmployeeType switch { "Admin" => 0, "Manager" => 1, "Consultant" => 2, _ => 3 })
        .ThenBy(entry => entry.Name)
        .ToList();
    }

    private async Task<StaffPermissionUserDTO> BuildUserAsync(
      SchoolUser user,
      string employeeType,
      CancellationToken cancellationToken)
    {
      var schools = await _context.Schools.AsNoTracking().OrderBy(school => school.Name).ToListAsync(cancellationToken);
      return new StaffPermissionUserDTO
      {
        UserId = user.Id,
        Name = $"{user.FirstName} {user.LastName}".Trim(),
        Account = user.PhoneNumber ?? user.Email ?? user.UserName ?? string.Empty,
        EmployeeType = employeeType,
        CanPublish = string.Equals(employeeType, "Manager", StringComparison.Ordinal),
        Active = user.DeactivatedAt == null,
        DeactivatedAt = user.DeactivatedAt == null ? null : DateTime.SpecifyKind(user.DeactivatedAt.Value, DateTimeKind.Utc),
        DeactivatedBy = user.DeactivatedBy,
        CanConfirmReceipts = user.CanConfirmReceipts,
        CanPaySchools = user.CanPaySchools,
        CanConfirmRefunds = user.CanConfirmRefunds,
        Schools = schools.Select(school => new StaffSchoolPermissionDTO
        {
          SchoolId = school.Id, SchoolName = school.Name,
          SchoolContent = true,
          Pricing = true,
          QuoteImage = true,
          Media = true,
          Students = true,
        }).ToList(),
      };
    }

    private static IEnumerable<Claim> ToClaims(StaffSchoolPermissionDTO school)
    {
      if (school.SchoolContent) yield return NewClaim(school.SchoolId, StaffPermissionScopes.SchoolContent);
      if (school.Pricing) yield return NewClaim(school.SchoolId, StaffPermissionScopes.Pricing);
      if (school.QuoteImage) yield return NewClaim(school.SchoolId, StaffPermissionScopes.QuoteImage);
      if (school.Media) yield return NewClaim(school.SchoolId, StaffPermissionScopes.Media);
      if (school.Students) yield return NewClaim(school.SchoolId, StaffPermissionScopes.Students);
    }
    private static Claim NewClaim(Guid schoolId, string scope) => new(ClaimType, ClaimValue(schoolId, scope));
    private static string ClaimValue(Guid schoolId, string scope) => $"{schoolId:N}:{scope}";
    private static Guid? ParseSchoolId(string value) => Guid.TryParseExact(value.Split(':')[0], "N", out var id) ? id : null;
    private static void SetAll(StaffSchoolPermissionDTO school, bool value) { school.SchoolContent = value; school.Pricing = value; school.QuoteImage = value; school.Media = value; school.Students = value; }
  }
}
