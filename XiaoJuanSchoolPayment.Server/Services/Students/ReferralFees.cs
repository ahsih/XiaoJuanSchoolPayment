namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// Referral fee rules (user decision 2026-12-02): a referrer (代理 or a referring student) earns a fixed amount in yuan (金额) or a
  /// percentage (百分比) of the school fees the student pays, taken from the order's quote in yuan; local fees are not counted.
  /// </summary>
  public static class ReferralFees
  {
    public const string Amount = "金额";
    public const string Percent = "百分比";

    public static decimal? Default(string? mode, decimal? amount, decimal? percent, decimal? quoteCny) =>
      mode == Percent
        ? percent is decimal p && quoteCny is decimal q ? Math.Round(q * p / 100m, 2) : null
        : amount;

    public static string? Validate(string? mode, decimal? amount, decimal? percent)
    {
      if (mode != null && mode != Amount && mode != Percent) return "推荐费方式只能是“金额”或“百分比”。";
      if (amount is < 0) return "推荐费金额不能是负数。";
      if (percent is < 0 or > 100) return "推荐费百分比要在 0 到 100 之间。";
      return null;
    }
  }
}
