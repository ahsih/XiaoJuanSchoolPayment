using System.Text.Json;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services;
using XiaoJuanSchoolPayment.Server.Services.Finance;
using XiaoJuanSchoolPayment.Server.Services.Notifications;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// Day-to-day work on online orders (2026-12-05, as on 线下订单): 提醒 marks saved at once, status and course account changed from a
  /// to-do row, 续费 linked to the previous order, and deletion of an order made by mistake (the owner at once, everybody else asks).
  /// </summary>
  public partial class OnlineOrdersController
  {
    /// <summary>pay: 已提醒收款; start: 已开课回访; renew: 已问续费; no-renew: 学生不续费 (online-order-follow-ups.ts decides when each is due).</summary>
    private static readonly Dictionary<string, string> MarkLabels = new()
    {
      ["pay"] = "已提醒收款",
      ["start"] = "已开课回访",
      ["renew"] = "已问续费",
      ["no-renew"] = "学生不续费",
    };

    [HttpPost("{id:guid}/reminders")]
    public async Task<ActionResult<OnlineOrderDTO>> MarkReminder(Guid id, [FromBody] OnlineReminderMarkRequestDTO request, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      var kind = (request.Kind ?? "").Trim();
      if (!MarkLabels.TryGetValue(kind, out var label)) return BadRequest("提醒类型无效。");
      var marks = Marks(order.ReminderMarksJson);
      var had = marks.ContainsKey(kind);
      if (request.Undo)
      {
        if (!had) return Ok(await LoadDtoAsync(id, cancellationToken));
        marks.Remove(kind);
      }
      else
      {
        marks[kind] = new OnlineReminderMarkDTO { At = DateTime.UtcNow, By = await CurrentUserNameAsync(await CurrentUserIdAsync()) };
      }
      order.ReminderMarksJson = marks.Count == 0 ? null : JsonSerializer.Serialize(marks, Json);
      order.LastUpdated = DateTime.UtcNow;
      new ChangeLog(_context, User).Field(LogOrder, id.ToString(), null, "提醒", request.Undo ? label : null, request.Undo ? "撤销" : label);
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(await LoadDtoAsync(id, cancellationToken));
    }

    /// <summary>Status (已取消 needs a reason) and 账号已开通 from a to-do row, logged like the editor.</summary>
    [HttpPost("{id:guid}/quick-status")]
    public async Task<ActionResult<OnlineOrderDTO>> QuickStatus(Guid id, [FromBody] OnlineQuickStatusDTO request, CancellationToken cancellationToken)
    {
      var order = await (await VisibleAsync()).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      var log = new ChangeLog(_context, User);
      var status = Clean(request.Status);
      if (status != null && status != order.Status)
      {
        if (!Statuses.Contains(status)) return BadRequest("订单状态无效。");
        var pauseError = PauseTransition(order, status);
        if (pauseError != null) return BadRequest(pauseError);
        string? reason = null;
        if (status == "已取消")
        {
          reason = Limit(Clean(request.CancelReason), 500);
          if (reason == null) return BadRequest("取消订单请填写取消原因和退款处理（退款金额，或不退）。");
        }
        log.Field(LogOrder, id.ToString(), null, "订单状态", order.Status, status);
        if (reason != null || order.CancelReason != null) log.Field(LogOrder, id.ToString(), null, "取消原因", order.CancelReason, reason);
        order.Status = status;
        order.CancelReason = reason;
        order.CancelledAt = status == "已取消" ? DateTime.UtcNow : null;
      }
      if (request.AccountOpened is bool opened && opened != order.AccountOpened)
      {
        log.Field(LogOrder, id.ToString(), null, "账号开通", order.AccountOpened ? "已开通" : "未开通", opened ? "已开通" : "未开通");
        order.AccountOpened = opened;
        order.AccountOpenedAt = opened ? DateTime.UtcNow : null;
      }
      order.LastUpdated = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);
      return Ok(await LoadDtoAsync(id, cancellationToken));
    }

    /// <summary>Deletes an online order made by mistake (the owner, with a reason); refused when it holds money or has a renewal.</summary>
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteOrder(Guid id, [FromQuery] string? reason, CancellationToken cancellationToken)
    {
      reason = Limit(Clean(reason), 200);
      if (reason == null) return BadRequest("请写删除原因。");
      var order = await _context.OnlineOrders.Include(x => x.StudentProfile).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      var blocked = await OnlineOrderDeletion.BlockerAsync(_context, order, cancellationToken);
      if (blocked != null) return Conflict(blocked);
      var name = await CurrentUserNameAsync(await CurrentUserIdAsync());
      var answered = await OnlineOrderDeletion.DeleteAsync(_context, new ChangeLog(_context, User) { Reason = reason }, order,
        order.StudentProfile == null ? null : StudentProfilesController.DisplayName(order.StudentProfile),
        row => { row.Status = OrderDeletionRequest.Deleted; row.DecidedAt = DateTime.UtcNow; row.DecidedByName = name; }, cancellationToken);
      await _context.SaveChangesAsync(cancellationToken);
      foreach (var row in answered)
      {
        _notifier.Resolve(Topics.OrderDelete(row.Id), User);
        _notifier.Send(Recipients.Users(row.RequestedByUserId), new Notice(NoticeCategory.Review, "order-delete-decided",
          $"{row.StudentName} {row.OrderNumber} 已按你的申请删除", row.Reason, "/admin/online-orders"), User);
      }
      return NoContent();
    }

    /// <summary>Asks the owner to delete an online order (管理, 顾问 and 助理顾问 who can open it), decided in 审核与发布.</summary>
    [HttpPost("{id:guid}/delete-request")]
    public async Task<ActionResult<OrderDeletionRequestDTO>> RequestDelete(Guid id, [FromBody] OrderDeleteReasonDTO request, CancellationToken cancellationToken)
    {
      var reason = Limit(Clean(request?.Reason), 500);
      if (reason == null) return BadRequest("请写删除原因，例如：和 OL-0120 是同一个学生，重复建单。");
      var order = await (await VisibleAsync()).Include(x => x.StudentProfile).FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
      if (order == null) return NotFound();
      var blocked = await OnlineOrderDeletion.BlockerAsync(_context, order, cancellationToken);
      if (blocked != null) return Conflict(blocked);
      if (await _context.OrderDeletionRequests.AnyAsync(x => x.OnlineOrderId == id && x.Status == OrderDeletionRequest.Pending, cancellationToken))
        return Conflict("这张订单已经申请删除，正在等老板审核。");
      var userId = await CurrentUserIdAsync();
      var studentName = order.StudentProfile == null ? null : StudentProfilesController.DisplayName(order.StudentProfile);
      var row = new OrderDeletionRequest
      {
        Id = Guid.NewGuid(), StudentApplicationId = Guid.Empty, OnlineOrderId = id, OrderNumber = order.OrderNumber,
        StudentName = Limit(studentName, 200), Reason = reason, RequestedByUserId = userId,
        RequestedByName = Limit(await CurrentUserNameAsync(userId), 256), RequestedAt = DateTime.UtcNow,
      };
      _context.OrderDeletionRequests.Add(row);
      new ChangeLog(_context, User) { Reason = reason }.Field(LogOrder, id.ToString(), null, "申请删除订单", null, "等老板审核");
      await _context.SaveChangesAsync(cancellationToken);
      _notifier.Send(Recipients.Owners, new Notice(NoticeCategory.Review, "order-delete-request", $"线上订单 {OnlineLabel(order)} 申请删除，等你审核",
        $"{reason}（{row.RequestedByName}）", AdminLinks.Reviews, Topics.OrderDelete(row.Id)), User);
      return Ok(ToDeleteDto(row, order, null));
    }

    internal static OrderDeletionRequestDTO ToDeleteDto(OrderDeletionRequest row, OnlineOrder? order, string? blocked) => new()
    {
      Id = row.Id, StudentApplicationId = row.StudentApplicationId, OnlineOrderId = row.OnlineOrderId, OrderNumber = row.OrderNumber,
      StudentName = row.StudentName, SchoolName = order == null ? "线上课程" : $"线上 · {order.Partner} · {order.PackageName}",
      StartDate = order?.StartDate, Status = order?.Status, Reason = row.Reason, RequestedByName = row.RequestedByName,
      RequestedAt = DateTime.SpecifyKind(row.RequestedAt, DateTimeKind.Utc), Blocked = blocked,
    };

    /// <summary>A renewal (续费) is written into the previous order's change log, so its history shows where the student went on.</summary>
    private async Task NotifyRenewedAsync(OnlineOrder order, Guid previousId, CancellationToken cancellationToken)
    {
      new ChangeLog(_context, User).Field(LogOrder, previousId.ToString(), null, "续费", null, $"已续费 {order.OrderNumber} · {order.PackageName}");
      await _context.SaveChangesAsync(cancellationToken);
    }

    private static Dictionary<string, OnlineReminderMarkDTO> Marks(string? json)
    {
      if (string.IsNullOrWhiteSpace(json)) return new();
      try
      {
        var marks = JsonSerializer.Deserialize<Dictionary<string, OnlineReminderMarkDTO>>(json, Json) ?? new();
        foreach (var mark in marks.Values) mark.At = DateTime.SpecifyKind(mark.At, DateTimeKind.Utc);
        return marks;
      }
      catch (JsonException) { return new(); }
    }
  }
}
