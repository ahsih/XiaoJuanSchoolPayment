using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using XiaoJuanSchoolPayment.Server.Data;
using XiaoJuanSchoolPayment.Server.Data.Config;
using XiaoJuanSchoolPayment.Server.Data.Models;
using XiaoJuanSchoolPayment.Server.Services.WeChat;

namespace XiaoJuanSchoolPayment.Server.Controllers
{
  /// <summary>
  /// 微信小程序密钥 (user request 2026-12-04): the owner pastes the mini program's AppSecret in the employee backend instead of
  /// editing the server's environment. WeChat checks it before it is saved; it is kept in <see cref="ServerSecret"/> and wins over
  /// WeChatMiniProgram__AppSecret, so a key reset in the WeChat console takes effect without a server login. Never returned.
  /// </summary>
  [ApiController]
  [Authorize(Roles = "Admin")]
  [Route("system-settings/wechat")]
  public class WeChatSettingsController : ControllerBase
  {
    public const string StoredAppSecretName = "WeChatMiniProgram:AppSecret";

    private readonly AppDbContext _context;
    private readonly WeChatApiClient _weChat;
    private readonly WeChatMiniProgramOptions _options;
    private readonly ILogger<WeChatSettingsController> _logger;

    public WeChatSettingsController(AppDbContext context, WeChatApiClient weChat, IOptions<WeChatMiniProgramOptions> options,
      ILogger<WeChatSettingsController> logger)
    {
      _context = context;
      _weChat = weChat;
      _options = options.Value;
      _logger = logger;
    }

    public sealed class WeChatSettingsDTO
    {
      public string AppId { get; set; } = "";
      /// <summary>Whether the server has a key at all (from here or from its environment).</summary>
      public bool AppSecretSet { get; set; }
      /// <summary>When the owner last saved one here; null when the key comes from the server environment or is missing.</summary>
      public DateTime? SavedAt { get; set; }
    }

    public sealed class SaveWeChatSecretDTO
    {
      [Required, MaxLength(128)]
      public string AppSecret { get; set; } = "";
    }

    [HttpGet]
    public async Task<ActionResult<WeChatSettingsDTO>> Get(CancellationToken cancellationToken)
    {
      var stored = await _context.ServerSecrets.AsNoTracking()
        .Where(secret => secret.Name == StoredAppSecretName).Select(secret => (DateTime?)secret.CreatedAt).FirstOrDefaultAsync(cancellationToken);
      return Ok(new WeChatSettingsDTO
      {
        AppId = _options.AppId,
        AppSecretSet = _options.CanCallApi,
        SavedAt = stored.HasValue ? DateTime.SpecifyKind(stored.Value, DateTimeKind.Utc) : null,
      });
    }

    [HttpPut]
    public async Task<ActionResult<WeChatSettingsDTO>> Save([FromBody] SaveWeChatSecretDTO request, CancellationToken cancellationToken)
    {
      // Copying from the console sometimes brings spaces or line breaks; a key is letters and digits only.
      var secret = new string((request.AppSecret ?? "").Where(c => !char.IsWhiteSpace(c)).ToArray());
      if (secret.Length < 16 || secret.Length > 64 || !secret.All(char.IsAsciiLetterOrDigit))
        return BadRequest(new { message = "这不像小程序密钥：AppSecret 是一串 32 位的字母和数字，请从小程序后台重新复制。" });

      var problem = await _weChat.CheckAppSecretAsync(secret, cancellationToken);
      if (problem != null) return BadRequest(new { message = problem });

      var stored = await _context.ServerSecrets.FirstOrDefaultAsync(x => x.Name == StoredAppSecretName, cancellationToken);
      if (stored == null)
      {
        stored = new ServerSecret { Name = StoredAppSecretName };
        _context.ServerSecrets.Add(stored);
      }
      stored.Value = secret;
      stored.CreatedAt = DateTime.UtcNow;
      await _context.SaveChangesAsync(cancellationToken);

      // Every WeChat service holds this same options object, so login, reminders and 小程序码 use the new key at once.
      _options.AppSecret = secret;
      _weChat.ForgetAccessToken();
      _logger.LogWarning("The WeChat mini program AppSecret was saved in the employee backend by {User}.",
        User.FindFirstValue(ClaimTypes.Name) ?? User.FindFirstValue(ClaimTypes.NameIdentifier));
      return await Get(cancellationToken);
    }

    /// <summary>At startup, after the migrations: a key saved here replaces the environment's.</summary>
    public static async Task LoadStoredAsync(AppDbContext context, WeChatMiniProgramOptions options, CancellationToken cancellationToken = default)
    {
      var stored = await context.ServerSecrets.AsNoTracking()
        .Where(secret => secret.Name == StoredAppSecretName).Select(secret => secret.Value).FirstOrDefaultAsync(cancellationToken);
      if (!string.IsNullOrWhiteSpace(stored)) options.AppSecret = stored;
    }
  }
}
