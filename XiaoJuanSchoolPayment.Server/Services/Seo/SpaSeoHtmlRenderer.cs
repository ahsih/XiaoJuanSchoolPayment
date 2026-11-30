using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace XiaoJuanSchoolPayment.Server.Services.Seo;

/// <summary>
/// Serves the Angular index.html for client routes with what crawlers that do not run JavaScript need
/// already in the HTML: the route's title, description, keywords, Open Graph/Twitter tags, canonical
/// link and JSON-LD, plus (for pages with their own SEO entry) FAQPage data and a short page summary
/// inside &lt;app-root&gt; that Angular replaces when it starts. Baidu, WeChat link previews and most AI
/// crawlers do not run JavaScript, so without this every URL looked like an empty homepage.
/// The data is wwwroot/seo-pages.json, generated at build time from the client's seo.service.ts and
/// geo-static-content.ts (scripts/export-seo-pages.cjs); the Angular SeoService keeps updating the
/// same tags during in-app navigation. Missing files fail safe: no index.html → 404 (as before),
/// no seo-pages.json → the original index.html.
/// </summary>
public sealed partial class SpaSeoHtmlRenderer
{
  private const string AppRootOpenTag = "<app-root>";

  private readonly IWebHostEnvironment _environment;
  private readonly ILogger<SpaSeoHtmlRenderer> _logger;
  private readonly Lazy<Template?> _template;

  public SpaSeoHtmlRenderer(IWebHostEnvironment environment, ILogger<SpaSeoHtmlRenderer> logger)
  {
    _environment = environment;
    _logger = logger;
    _template = new Lazy<Template?>(LoadTemplate, LazyThreadSafetyMode.ExecutionAndPublication);
  }

  /// <summary>The HTML for <paramref name="requestPath"/>, or null when there is no built index.html.</summary>
  public string? Render(string requestPath, string origin)
  {
    var template = _template.Value;
    if (template == null)
    {
      return null;
    }

    if (template.Data == null)
    {
      return template.OriginalHtml;
    }

    var data = template.Data;
    var path = NormalizePath(requestPath);
    var exactPage = data.Pages.GetValueOrDefault(path);
    SeoEntry page = exactPage
      ?? data.Sections.FirstOrDefault(section => path.StartsWith(section.Prefix, StringComparison.Ordinal))
      ?? data.Default!;

    var canonical = origin + path;
    var image = page.Image.StartsWith("http://", StringComparison.OrdinalIgnoreCase)
      || page.Image.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
        ? page.Image
        : origin + (page.Image.StartsWith('/') ? page.Image : "/" + page.Image);

    var tags = new StringBuilder()
      .Append("<title>").Append(Encode(page.Title)).Append("</title>\n")
      .Append(Meta("name", "description", page.Description))
      .Append(Meta("name", "keywords", page.Keywords))
      .Append(Meta("property", "og:site_name", data.SiteName))
      .Append(Meta("property", "og:type", page.Type))
      .Append(Meta("property", "og:title", page.Title))
      .Append(Meta("property", "og:description", page.Description))
      .Append(Meta("property", "og:url", canonical))
      .Append(Meta("property", "og:image", image))
      .Append(Meta("name", "twitter:card", "summary_large_image"))
      .Append(Meta("name", "twitter:title", page.Title))
      .Append(Meta("name", "twitter:description", page.Description))
      .Append(Meta("name", "twitter:image", image))
      .Append("<link rel=\"canonical\" href=\"").Append(Encode(canonical)).Append("\" />\n");

    // JSON-LD: the page's own graph for exact pages, otherwise only the site-level WebSite/Organization
    // (a section or default match can be any URL, so its breadcrumbs and WebPage are left to the client).
    var jsonOrigin = JsonOrigin(origin);
    var jsonLd = string.IsNullOrEmpty(exactPage?.JsonLd) ? data.SiteJsonLd : exactPage!.JsonLd;
    if (!string.IsNullOrEmpty(jsonLd))
    {
      tags.Append("<script type=\"application/ld+json\" id=\"seo-json-ld\">")
        .Append(jsonLd.Replace(data.OriginToken, jsonOrigin, StringComparison.Ordinal))
        .Append("</script>\n");
    }

    if (!string.IsNullOrEmpty(exactPage?.FaqJsonLd))
    {
      tags.Append("<script type=\"application/ld+json\" id=\"seo-faq-json-ld\" data-path=\"").Append(Encode(path)).Append("\">")
        .Append(exactPage.FaqJsonLd.Replace(data.OriginToken, jsonOrigin, StringComparison.Ordinal))
        .Append("</script>\n");
    }

    var html = new StringBuilder(template.BeforeHeadEnd.Length + template.FromHeadEnd.Length + 16_384)
      .Append(template.BeforeHeadEnd)
      .Append(tags);
    if (!string.IsNullOrEmpty(exactPage?.BodyHtml) && template.AppRootContentIndex > 0)
    {
      html.Append(template.FromHeadEnd, 0, template.AppRootContentIndex)
        .Append(data.StaticStart)
        .Append(exactPage.BodyHtml)
        .Append(data.StaticEnd)
        .Append(template.FromHeadEnd, template.AppRootContentIndex, template.FromHeadEnd.Length - template.AppRootContentIndex);
    }
    else
    {
      html.Append(template.FromHeadEnd);
    }

    return html.ToString();
  }

  /// <summary>The /llms.txt text with absolute links, or null when the build did not produce one.</summary>
  public string? RenderLlmsTxt(string origin)
  {
    var data = _template.Value?.Data;
    return string.IsNullOrEmpty(data?.LlmsTxt)
      ? null
      : data.LlmsTxt.Replace(data.OriginToken, origin, StringComparison.Ordinal);
  }

  private static string NormalizePath(string rawPath)
  {
    // Same rule as the client SeoService: drop trailing slashes except for the root.
    var trimmed = (rawPath ?? string.Empty).TrimEnd('/');
    return trimmed.Length == 0 ? "/" : trimmed;
  }

  private static string Meta(string attribute, string key, string content) =>
    $"<meta {attribute}=\"{key}\" content=\"{Encode(content)}\" />\n";

  private static string Encode(string value) => WebUtility.HtmlEncode(value ?? string.Empty);

  // The origin as JSON string content: the default encoder also escapes "<", ">" and "&".
  private static string JsonOrigin(string origin) => JsonSerializer.Serialize(origin)[1..^1];

  [GeneratedRegex(
    """<title>[\s\S]*?</title>\s*|<meta\s[^>]*?(?:name|property)="(?:description|keywords|og:[a-z_:]+|twitter:[a-z_:]+)"[^>]*>\s*|<link\s[^>]*?rel="canonical"[^>]*>\s*""",
    RegexOptions.IgnoreCase)]
  private static partial Regex SeoTagPattern();

  private Template? LoadTemplate()
  {
    var webRoot = _environment.WebRootPath;
    var indexPath = string.IsNullOrEmpty(webRoot) ? null : Path.Combine(webRoot, "index.html");
    if (indexPath == null || !File.Exists(indexPath))
    {
      return null;
    }

    var originalHtml = File.ReadAllText(indexPath);
    var dataPath = Path.Combine(webRoot!, "seo-pages.json");
    SeoData? data = null;
    try
    {
      if (File.Exists(dataPath))
      {
        data = JsonSerializer.Deserialize<SeoData>(File.ReadAllText(dataPath), new JsonSerializerOptions
        {
          PropertyNameCaseInsensitive = true,
        });
      }
    }
    catch (JsonException ex)
    {
      _logger.LogError(ex, "seo-pages.json is invalid; serving index.html without per-page SEO tags.");
      data = null;
    }

    var stripped = SeoTagPattern().Replace(originalHtml, string.Empty);
    var headEnd = stripped.IndexOf("</head>", StringComparison.OrdinalIgnoreCase);
    if (data?.Default == null || headEnd < 0)
    {
      _logger.LogWarning("Per-page SEO tags are disabled: seo-pages.json is missing or index.html has no </head>.");
      return new Template(originalHtml, null, originalHtml, string.Empty, -1);
    }

    data.Sections ??= [];
    data.Pages ??= new Dictionary<string, SeoEntry>(StringComparer.Ordinal);
    if (string.IsNullOrEmpty(data.OriginToken))
    {
      // Without a token nothing can be made absolute, so leave the JSON-LD and llms.txt out.
      data.SiteJsonLd = string.Empty;
      data.LlmsTxt = string.Empty;
      data.OriginToken = "\0";
      foreach (var entry in data.Pages.Values)
      {
        entry.JsonLd = string.Empty;
        entry.FaqJsonLd = string.Empty;
      }
    }

    var fromHeadEnd = stripped[headEnd..];
    var appRoot = fromHeadEnd.IndexOf(AppRootOpenTag, StringComparison.OrdinalIgnoreCase);
    var appRootContentIndex = appRoot < 0 ? -1 : appRoot + AppRootOpenTag.Length;
    if (appRootContentIndex < 0)
    {
      _logger.LogWarning("index.html has no <app-root>; page summaries for crawlers are disabled.");
    }

    return new Template(originalHtml, data, stripped[..headEnd], fromHeadEnd, appRootContentIndex);
  }

  /// <param name="AppRootContentIndex">Offset in <paramref name="FromHeadEnd"/> just after &lt;app-root&gt;, or -1.</param>
  private sealed record Template(string OriginalHtml, SeoData? Data, string BeforeHeadEnd, string FromHeadEnd, int AppRootContentIndex);

  private sealed class SeoData
  {
    public string SiteName { get; set; } = string.Empty;
    public string OriginToken { get; set; } = string.Empty;
    public string SiteJsonLd { get; set; } = string.Empty;
    public string StaticStart { get; set; } = string.Empty;
    public string StaticEnd { get; set; } = string.Empty;
    public string LlmsTxt { get; set; } = string.Empty;
    public SeoEntry? Default { get; set; }
    public Dictionary<string, SeoEntry> Pages { get; set; } = new(StringComparer.Ordinal);
    public List<SeoSection> Sections { get; set; } = [];
  }

  private class SeoEntry
  {
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Keywords { get; set; } = string.Empty;
    public string Image { get; set; } = string.Empty;
    public string Type { get; set; } = "website";
    public string JsonLd { get; set; } = string.Empty;
    public string FaqJsonLd { get; set; } = string.Empty;
    public string BodyHtml { get; set; } = string.Empty;
  }

  private sealed class SeoSection : SeoEntry
  {
    public string Prefix { get; set; } = string.Empty;
  }
}
