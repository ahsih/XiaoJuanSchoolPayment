using System.ComponentModel.DataAnnotations;

namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// A secret the server generated itself and keeps in the database so it survives restarts and redeploys,
  /// used only when the environment does not supply the setting (the JWT signing key, 2026-12-04). Also the WeChat mini
  /// program AppSecret the owner saves in the employee backend (WeChatSettingsController, 2026-12-04), which wins over
  /// the environment; <see cref="CreatedAt"/> is then when it was last saved. Never returned by any API.
  /// </summary>
  public class ServerSecret
  {
    [Key]
    [MaxLength(64)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(256)]
    public string Value { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }
  }
}
