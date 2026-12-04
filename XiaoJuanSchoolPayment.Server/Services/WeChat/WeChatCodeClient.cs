using System.Collections.Concurrent;
using System.Net.Http.Json;
using Microsoft.Extensions.Options;
using XiaoJuanSchoolPayment.Server.Data.Config;

namespace XiaoJuanSchoolPayment.Server.Services.WeChat
{
  /// <summary>
  /// Mini program codes (小程序码, wxa/getwxacodeunlimit) for referral sharing. The image for a scene never changes, so it is
  /// kept in memory after the first call. Returns null when WeChat is not configured or refuses, and callers then hide the code.
  /// </summary>
  public sealed class WeChatCodeClient
  {
    public const string ReferralPage = "pages/referral/referral";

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
      for (var attempt = 0; attempt < 2; attempt++)
      {
        var token = await _api.GetAccessTokenAsync(skipCache: attempt > 0, cancellationToken);
        if (token == null) return null;
        var client = _httpClientFactory.CreateClient("WeChat");
        using var response = await client.PostWeChatJsonAsync($"wxa/getwxacodeunlimit?access_token={Uri.EscapeDataString(token)}", new
        {
          scene,
          page = ReferralPage,
          // An unreleased page cannot be checked; trial and developer versions open it anyway.
          check_path = false,
          env_version = _options.MiniProgramState switch { "trial" => "trial", "developer" => "develop", _ => "release" },
          width = 430,
        }, cancellationToken);
        var bytes = await response.Content.ReadAsByteArrayAsync(cancellationToken);
        var isImage = response.IsSuccessStatusCode && bytes.Length > 8 && bytes[0] == 0x89 && bytes[1] == 0x50 && bytes[2] == 0x4E && bytes[3] == 0x47;
        if (isImage)
        {
          _images[scene] = bytes;
          return bytes;
        }
        // An error is JSON; 40001 / 42001 mean the token is stale, so ask once more with a fresh one.
        var text = System.Text.Encoding.UTF8.GetString(bytes);
        if (attempt == 0 && (text.Contains("40001") || text.Contains("42001"))) continue;
        _logger.LogWarning("WeChat refused a referral code image: {Reply}", text.Length > 200 ? text[..200] : text);
        return null;
      }
      return null;
    }
  }
}
