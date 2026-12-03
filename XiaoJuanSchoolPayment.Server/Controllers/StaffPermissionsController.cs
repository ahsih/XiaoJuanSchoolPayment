using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using XiaoJuanSchoolPayment.Server.Data.DTO;
using XiaoJuanSchoolPayment.Server.Interface;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  [ApiController]
  [Route("staff-permissions")]
  public class StaffPermissionsController : ControllerBase
  {
    private readonly IStaffPermissionService _permissions;
    public StaffPermissionsController(IStaffPermissionService permissions) { _permissions = permissions; }

    [Authorize(Roles = "Admin,Manager")]
    [HttpGet]
    public async Task<ActionResult<IList<StaffPermissionUserDTO>>> GetAll(CancellationToken cancellationToken) =>
      Ok(await _permissions.GetStaffAsync(cancellationToken));

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("me")]
    public async Task<ActionResult<StaffPermissionUserDTO>> GetMine(CancellationToken cancellationToken)
    {
      var result = await _permissions.GetMineAsync(User, cancellationToken);
      return result == null ? Unauthorized() : Ok(result);
    }

    /// <summary>Deactivate (active: false) or restore an employee who has left; Admin only (user decision 2026-11-30).</summary>
    /// <summary>Only the owner opens money rights to an employee (user decision 2026-12-03).</summary>
    [Authorize(Roles = "Admin")]
    [HttpPut("{userId}/money-rights")]
    public async Task<ActionResult<StaffPermissionUserDTO>> SetMoneyRights(string userId, SetMoneyRightsDTO request, CancellationToken cancellationToken)
    {
      try
      {
        var result = await _permissions.SetMoneyRightsAsync(userId, request, User, cancellationToken);
        return result == null ? NotFound("没有找到该员工账号。") : Ok(result);
      }
      catch (ArgumentException ex)
      {
        return BadRequest(ex.Message);
      }
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPut("{userId}/active")]
    public async Task<ActionResult<StaffPermissionUserDTO>> SetActive(string userId, UpdateEmployeeActiveDTO request, CancellationToken cancellationToken)
    {
      try
      {
        var result = await _permissions.SetActiveAsync(userId, request.Active, User, cancellationToken);
        return result == null ? NotFound("没有找到该员工账号。") : Ok(result);
      }
      catch (ArgumentException ex)
      {
        return BadRequest(ex.Message);
      }
    }

    [Authorize(Roles = "Admin,Manager,Staff")]
    [HttpGet("directory")]
    public async Task<ActionResult<IList<EmployeeDirectoryEntryDTO>>> GetDirectory(CancellationToken cancellationToken) =>
      Ok(await _permissions.GetDirectoryAsync(cancellationToken));

    [Authorize(Roles = "Admin,Manager")]
    [HttpPut("{userId}")]
    public async Task<ActionResult<StaffPermissionUserDTO>> Update(string userId, UpdateStaffPermissionsDTO request, CancellationToken cancellationToken)
    {
      var result = await _permissions.UpdateAsync(userId, request.Schools, cancellationToken);
      return result == null ? NotFound("没有找到该员工账号。") : Ok(result);
    }

    [Authorize(Roles = "Admin,Manager")]
    [HttpPut("{userId}/employee-type")]
    public async Task<ActionResult<StaffPermissionUserDTO>> UpdateEmployeeType(
      string userId,
      UpdateEmployeeTypeDTO request,
      CancellationToken cancellationToken)
    {
      try
      {
        var result = await _permissions.UpdateEmployeeTypeAsync(userId, request.EmployeeType, User, cancellationToken);
        return result == null ? NotFound("没有找到该员工账号。") : Ok(result);
      }
      catch (ArgumentException ex)
      {
        return BadRequest(ex.Message);
      }
    }
  }
}
