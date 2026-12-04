using System.Text.Json;
using Microsoft.Extensions.Options;

namespace XiaoJuanSchoolPayment.Server.Services.Storage;

/// <summary>
/// Site videos served from Tencent COS behind a CDN (user decision 2026-12-04, docs/agents/media-cdn.md).
/// Pages keep their /assets/... video paths. When MediaCdn:BaseUrl is set, a request for a video listed in
/// wwwroot/assets/media-cdn.json (written by tools/media-cdn after the upload) is redirected to its copy on
/// the CDN, and those videos are left out of the Docker build. Without a base URL, or for a video the
/// manifest does not list, the site serves its own file as before.
/// </summary>
public sealed class MediaCdnOptions
{
  /// <summary>The CDN origin, for example https://media.sidaqihang.com; empty turns the redirects off.</summary>
  public string? BaseUrl { get; set; }

  /// <summary>The manifest, relative to the web root.</summary>
  public string ManifestPath { get; set; } = "assets/media-cdn.json";
}

public sealed class MediaCdnRedirects
{
  private static readonly JsonSerializerOptions JsonOptions = new() { PropertyNameCaseInsensitive = true };
  private readonly Dictionary<string, string> _targets = new(StringComparer.Ordinal);

  public MediaCdnRedirects(IOptions<MediaCdnOptions> options, IWebHostEnvironment environment, ILogger<MediaCdnRedirects> logger)
  {
    var baseUrl = options.Value.BaseUrl?.Trim().TrimEnd('/');
    if (string.IsNullOrEmpty(baseUrl))
    {
      return;
    }

    if (!Uri.TryCreate(baseUrl, UriKind.Absolute, out var baseUri) || baseUri.Scheme != Uri.UriSchemeHttps)
    {
      logger.LogError("MediaCdn:BaseUrl must be an absolute https URL; videos are served from the site itself.");
      return;
    }

    var manifestPath = string.IsNullOrEmpty(environment.WebRootPath)
      ? null
      : Path.Combine(environment.WebRootPath, options.Value.ManifestPath);
    if (manifestPath is null || !File.Exists(manifestPath))
    {
      logger.LogWarning("MediaCdn manifest {Path} is missing; videos are served from the site itself.", manifestPath);
      return;
    }

    try
    {
      using var stream = File.OpenRead(manifestPath);
      var manifest = JsonSerializer.Deserialize<Manifest>(stream, JsonOptions);
      foreach (var (path, file) in manifest?.Files ?? [])
      {
        if (!path.StartsWith("/assets/", StringComparison.Ordinal) || string.IsNullOrWhiteSpace(file?.Key))
        {
          continue;
        }

        _targets[path] = baseUrl + "/" + string.Join('/', file.Key.Split('/').Select(Uri.EscapeDataString));
      }

      logger.LogInformation("MediaCdn: {Count} videos are served from {BaseUrl}.", _targets.Count, baseUrl);
    }
    catch (Exception ex) when (ex is JsonException or IOException)
    {
      _targets.Clear();
      logger.LogError(ex, "MediaCdn manifest {Path} could not be read; videos are served from the site itself.", manifestPath);
    }
  }

  public bool Enabled => _targets.Count > 0;

  /// <summary>The CDN URL for a request path such as /assets/ev/videos/campus-tour.mp4, or null.</summary>
  public string? Find(PathString path) =>
    path.HasValue && _targets.TryGetValue(path.Value!, out var target) ? target : null;

  private sealed record Manifest(Dictionary<string, ManifestFile?>? Files);

  private sealed record ManifestFile(string? Key, long Size);
}

public static class MediaCdnExtensions
{
  public static IServiceCollection AddMediaCdn(this IServiceCollection services, IConfiguration configuration)
  {
    services.Configure<MediaCdnOptions>(configuration.GetSection("MediaCdn"));
    services.AddSingleton<MediaCdnRedirects>();
    return services;
  }

  /// <summary>Goes before UseStaticFiles: a GET or HEAD for a listed video gets a temporary redirect to the CDN.</summary>
  public static IApplicationBuilder UseMediaCdnRedirects(this IApplicationBuilder app)
  {
    var redirects = app.ApplicationServices.GetRequiredService<MediaCdnRedirects>();
    if (!redirects.Enabled)
    {
      return app;
    }

    return app.Use(async (context, next) =>
    {
      var request = context.Request;
      if ((HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method))
          && redirects.Find(request.Path) is { } target)
      {
        context.Response.StatusCode = StatusCodes.Status302Found;
        context.Response.Headers.Location = target;
        // A replaced video gets a new CDN address (its key carries a content hash), so keep this short.
        context.Response.Headers.CacheControl = "public, max-age=600";
        return;
      }

      await next();
    });
  }
}
