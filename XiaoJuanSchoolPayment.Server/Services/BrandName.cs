using System.Diagnostics.CodeAnalysis;
using System.Text.RegularExpressions;

namespace XiaoJuanSchoolPayment.Server.Services;

/// <summary>
/// The brand is "思达启航" everywhere (user decision 2026-11-18). Text saved before that still says
/// "思达折扣", "通过思达报名", "思达启航教育" and so on, in published school content and in the older
/// price tables; responses run it through <see cref="Normalize"/> so visitors, quote images and the
/// mini program see the unified name without a data migration.
/// Never apply it to the names <c>DataInitialize</c> matches on (for example the fee name "思达折扣"):
/// the insert-only seed looks rows up by name and would insert a second row.
/// </summary>
public static class BrandName
{
  public const string Name = "思达启航";

  private static readonly Regex ShortName = new("思达(?!启航)", RegexOptions.CultureInvariant);
  private static readonly Regex Suffixed = new("思达启航(?:教育|游学)", RegexOptions.CultureInvariant);

  [return: NotNullIfNotNull(nameof(text))]
  public static string? Normalize(string? text)
  {
    if (string.IsNullOrEmpty(text) || !text.Contains("思达", StringComparison.Ordinal))
    {
      return text;
    }

    return Suffixed.Replace(ShortName.Replace(text, Name), Name);
  }
}
