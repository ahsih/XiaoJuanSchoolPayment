using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  /// <summary>微信扫码登录官网 (2026-12-04): the code shown on the login page. The secret stays in that browser and is only sent back when polling.</summary>
  public class ScanLoginCreatedDTO
  {
    public required string Ticket { get; set; }
    public required string Secret { get; set; }
    /// <summary>data:image/png;base64 of the 小程序码.</summary>
    public required string Image { get; set; }
    public DateTime ExpiresAt { get; set; }
  }

  public class ScanLoginPollDTO
  {
    [Required, MaxLength(40)]
    public string Ticket { get; set; } = string.Empty;
    [Required, MaxLength(100)]
    public string Secret { get; set; } = string.Empty;
  }

  public class ScanLoginStatusDTO
  {
    /// <summary>waiting, scanned, confirmed, cancelled or expired.</summary>
    public required string State { get; set; }
    public string? Message { get; set; }
    /// <summary>Only with confirmed: the same answer as POST /auth/login.</summary>
    public JWTLoginTokenDTO? Login { get; set; }
  }

  public class ScanLoginTicketDTO
  {
    [Required, MaxLength(40)]
    public string Ticket { get; set; } = string.Empty;
  }

  /// <summary>Shown on the phone before confirming: whose account the computer will be signed in to.</summary>
  public class ScanLoginAccountDTO
  {
    public required string Name { get; set; }
    /// <summary>老板, 管理, 顾问, 代理 or 学员.</summary>
    public required string Role { get; set; }
  }

  public class StaffWeChatLoginDTO
  {
    public bool Available { get; set; }
    public bool Bound { get; set; }
  }
}
