using System.Collections.Concurrent;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;
using XiaoJuanSchoolPayment.Server.Data.Config;

namespace XiaoJuanSchoolPayment.Server.Services.WeChat
{
  /// <summary>
  /// Mini program codes (小程序码, wxa/getwxacodeunlimit) for referral sharing and 扫码登录. A referral image never changes, so it is
  /// kept in memory after the first call. Returns null when WeChat is not configured or refuses, and callers then hide the code.
  /// </summary>
  public sealed class WeChatCodeClient
  {
    public const string ReferralPage = "pages/referral/referral";
    public const string ScanLoginPage = "pages/scan-login/scan-login";

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly WeChatApiClient _api;
    private readonly WeChatMiniProgramOptions _options;
    private readonly ILogger<WeChatCodeClient> _logger;
    private readonly ConcurrentDictionary<string, byte[]> _images = new(StringComparer.Ordinal);

    public WeChatCodeClient(IHttpClientFactory httpClientFactory, WeChatApiClient api, IOptions<WeChatMiniProgramOptions> options,
      ILogger<WeChatCodeClient> logger)
    {
      _httpClientFactory = httpClientFactory;
      _api = api;
      _options = options.Value;
      _logger = logger;
    }

    public bool Enabled => _api.Enabled;

    /// <summary>PNG of the code that opens <see cref="ReferralPage"/> with scene "r=CODE".</summary>
    public async Task<byte[]?> ReferralCodeAsync(string referralCode, CancellationToken cancellationToken)
    {
      if (!Enabled) return null;
      var scene = "r=" + referralCode;
      if (_images.TryGetValue(scene, out var cached)) return cached;
      // An unreleased page cannot be checked; trial and developer versions open it anyway.
      var bytes = await FetchAsync(scene, ReferralPage, checkPath: false, cancellationToken);
      if (bytes != null) _images[scene] = bytes;
      return bytes;
    }

    /// <summary>
    /// 微信扫码登录官网 (2026-12-04): a one-time code that opens <see cref="ScanLoginPage"/> with scene "q=TICKET". Never cached.
    /// For the released mini program WeChat checks the page, so the code is refused (null) until a version with the page is out.
    /// </summary>
    public Task<byte[]?> ScanLoginCodeAsync(string ticket, CancellationToken cancellationToken)
    {
      if (!Enabled) return Task.FromResult<byte[]?>(null);
      return FetchAsync("q=" + ticket, ScanLoginPage, checkPath: EnvVersion == "release", cancellationToken);
    }

    private string EnvVersion => _options.MiniProgramState switch { "trial" => "trial", "developer" => "develop", _ => "release" };

    private async Task<byte[]?> FetchAsync(string scene, string page, bool checkPath, CancellationToken cancellationToken)
    {
      for (var attempt = 0; attempt < 2; attempt++)
      {
        var token = await _api.GetAccessTokenAsync(skipCache: attempt > 0, cancellationToken);
        if (token == null) return null;
        var client = _httpClientFactory.CreateClient("WeChat");
        using var response = await client.PostWeChatJsonAsync($"wxa/getwxacodeunlimit?access_token={Uri.EscapeDataString(token)}", new
        {
          scene,
          page,
          check_path = checkPath,
          env_version = EnvVersion,
          width = 430,
        }, cancellationToken);
        var bytes = await response.Content.ReadAsByteArrayAsync(cancellationToken);
        var isImage = response.IsSuccessStatusCode && bytes.Length > 8 && bytes[0] == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47;
        if (isImage) return bytes;
        // An error is JSON; 40001 / 42001 mean the token is stale, so ask once more with a fresh one. 41030: the page is not in
        // the released version yet.
        var text = System.Text.Encoding.UTF8.GetString(bytes);
        if (attempt == 0 && (text.Contains("40001") || text.Contains("42001"))) continue;
        _logger.LogWarning("WeChat refused a mini program code for {Page}: {Reply}", page, text.Length > 200 ? text[..200] : text);
        return null;
      }
      return null;
    }
  }
}
