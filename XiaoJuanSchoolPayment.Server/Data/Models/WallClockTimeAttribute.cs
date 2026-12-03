namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// A DateTime column that holds a calendar date or a local time as a person entered it (a start date, a birthday, the
  /// minute a student paid, a flight's landing time), not a UTC instant. It is read back without a time zone and the API
  /// sends it without <c>Z</c>, so pages show it exactly as entered. Every DateTime column without this attribute is a
  /// UTC instant (<c>DateTime.UtcNow</c>) and is sent with <c>Z</c>; see <see cref="UtcDateTimes"/>.
  /// </summary>
  [AttributeUsage(AttributeTargets.Property)]
  public sealed class WallClockTimeAttribute : Attribute { }
}
