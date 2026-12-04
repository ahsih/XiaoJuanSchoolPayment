using System.Text;
using System.Text.Json;

namespace XiaoJuanSchoolPayment.Server.Services.WeChat;

/// <summary>
/// POSTs JSON to the WeChat server API with a Content-Length. WeChat answers HTTP 412 to a chunked body, which is what
/// HttpClient.PostAsJsonAsync sends, so every token, 小程序码 and subscribe-message call failed (found 2026-12-04).
/// </summary>
public static class WeChatHttp
{
  private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

  public static Task<HttpResponseMessage> PostWeChatJsonAsync(this HttpClient client, string url, object body, CancellationToken cancellationToken)
  {
    var content = new StringContent(JsonSerializer.Serialize(body, JsonOptions), Encoding.UTF8, "application/json");
    return client.PostAsync(url, content, cancellationToken);
  }
}
