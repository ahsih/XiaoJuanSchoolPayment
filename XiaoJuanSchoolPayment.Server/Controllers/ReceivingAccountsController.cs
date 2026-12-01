using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>Standard receiving-account names (user decision 2026-11-30): every employee reads them, 管理 and Admin maintain them.</summary>
  [ApiController]
  [Route("finance/receiving-accounts")]
  [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
  public class ReceivingAccountsController : ControllerBase
  {
    private readonly AppDbContext _context;
    public ReceivingAccountsController(AppDbContext context) { _context = context; }

    public sealed class ReceivingAccountDTO
    {
      public Guid Id { get; set; }
      public string Name { get; set; } = string.Empty;
      public string? Note { get; set; }
      public bool Active { get; set; } = true;
      public int SortOrder { get; set; }
    }

    [HttpGet]
    [Authorize(Roles = "Admin,Manager,Staff")]
    public async Task<ActionResult<IList<ReceivingAccountDTO>>> GetAll(CancellationToken cancellationToken)
    {
      var rows = await _context.ReceivingAccounts.AsNoTracking().OrderBy(x => x.SortOrder).ThenBy(x => x.Name).ToListAsync(cancellationToken);
      return Ok(rows.Select(ToDto).ToList());
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<ActionResult<ReceivingAccountDTO>> Create([FromBody] ReceivingAccountDTO request, CancellationToken cancellationToken)
    {
      var name = Clean(request.Name);
      if (name == null) return BadRequest("请填写账户名称。");
      if (await _context.ReceivingAccounts.AnyAsync(x => x.Name == name, cancellationToken)) return Conflict("已经有同名账户。");
      var maxOrder = await _context.ReceivingAccounts.Select(x => (int?)x.SortOrder).MaxAsync(cancellationToken) ?? 0;
      var row = new ReceivingAccount
      {
        Id = Guid.NewGuid(),
        Name = name,
        Note = Clean(request.Note, 200),
        Active = true,
        SortOrder = maxOrder + 1,
        CreatedAt = DateTime.UtcNow,
      };
      _context.ReceivingAccounts.Add(row);
      new ChangeLog(_context, User).Field("ReceivingAccount", row.Id.ToString(), null, "新增收款账户", null, name);
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(row));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<ActionResult<ReceivingAccountDTO>> Update(Guid id, [FromBody] ReceivingAccountDTO request, CancellationToken cancellationToken)
    {
      var row = await _context.ReceivingAccounts.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (row == null) return NotFound();
      var name = Clean(request.Name);
      if (name == null) return BadRequest("请填写账户名称。");
      if (name != row.Name && await _context.ReceivingAccounts.AnyAsync(x => x.Name == name, cancellationToken)) return Conflict("已经有同名账户。");

      var log = new ChangeLog(_context, User);
      log.Field("ReceivingAccount", row.Id.ToString(), null, "收款账户名称", row.Name, name);
      log.Field("ReceivingAccount", row.Id.ToString(), null, "收款账户状态", row.Active ? "使用中" : "已停用", request.Active ? "使用中" : "已停用");
      if (name != row.Name)
      {
        // Payments store the account name; a rename keeps them on the same account.
        await _context.StudentPayments.Where(x => x.ReceivingAccount == row.Name)
          .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.ReceivingAccount, name), cancellationToken);
      }
      row.Name = name;
      row.Note = Clean(request.Note, 200);
      row.Active = request.Active;
      row.SortOrder = request.SortOrder;
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(ToDto(row));
    }

    private static ReceivingAccountDTO ToDto(ReceivingAccount row) =>
      new() { Id = row.Id, Name = row.Name, Note = row.Note, Active = row.Active, SortOrder = row.SortOrder };

    private static string? Clean(string? value, int max = 100)
    {
      var text = value?.Trim();
      if (string.IsNullOrEmpty(text)) return null;
      return text.Length > max ? text[..max] : text;
    }
  }
}
