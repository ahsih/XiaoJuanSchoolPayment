namespace XiaoJuanSchoolPayment.Server.Services
{
  /// <summary>
  /// The balance-payment rule (user decision 2026-11-30, docs/agents/finance.md). The course Monday is the Monday of the entry week; a
  /// Saturday or Sunday entry counts from the following Monday. CIA and every school outside the Philippines need the balance 4 weeks
  /// before the course Monday, every other Philippine school 3 weeks before. Students are reminded every day from that Monday to
  /// Friday; Friday is the deadline and the final warning, because after it the school cancels the place and keeps the prepaid deposit.
  /// Example: entry Sunday 2026-12-27, course Monday 2026-12-28, other school: remind 2026-12-07 to 2026-12-11, warn on 2026-12-11.
  /// </summary>
  public static class BalanceDeadline
  {
    /// <summary>
    /// Names that mark a school outside the Philippines. Every Philippine school name in the database starts with 菲律宾 or is one of
    /// the bare English names below, so a school is overseas only when it matches one of these words; extend the list when an overseas
    /// school is added to the database.
    /// </summary>
    private static readonly string[] OverseasMarkers =
    [
      "英国", "爱尔兰", "新加坡", "加拿大", "美国", "澳大利亚", "新西兰", "马耳他",
      "Burlington", "St Giles", "ATC", "Emerald", "Canadian Education", "Singapore", "Dublin", "London",
    ];

    public static DateTime CourseMonday(DateTime start)
    {
      var date = start.Date;
      return date.DayOfWeek switch
      {
        DayOfWeek.Saturday => date.AddDays(2),
        DayOfWeek.Sunday => date.AddDays(1),
        _ => date.AddDays(-(((int)date.DayOfWeek + 6) % 7)),
      };
    }

    public static bool NeedsFourWeeks(string? schoolName)
    {
      var name = schoolName ?? string.Empty;
      if (name.StartsWith("CIA", StringComparison.Ordinal) || name.Contains(" CIA", StringComparison.Ordinal)) return true;
      return OverseasMarkers.Any(marker => name.Contains(marker, StringComparison.OrdinalIgnoreCase));
    }

    public static int LeadWeeks(string? schoolName) => NeedsFourWeeks(schoolName) ? 4 : 3;

    /// <summary>The reminder week: its Monday and its Friday (the deadline).</summary>
    public static (DateTime Monday, DateTime Friday) ReminderWeek(DateTime start, string? schoolName)
    {
      var monday = CourseMonday(start).AddDays(-7 * LeadWeeks(schoolName));
      return (monday, monday.AddDays(4));
    }
  }
}
