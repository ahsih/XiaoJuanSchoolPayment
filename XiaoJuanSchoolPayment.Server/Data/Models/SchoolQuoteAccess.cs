namespace XiaoJuanSchoolPayment.Server.Data.Models
{
  /// <summary>
  /// Who may use the quote calculator on one public school page (user decision 2026-11-30). A page without a row is
  /// public; a row with EmployeeOnly shows the calculator only to signed-in Admin, Manager and Staff accounts.
  /// Keyed by the page path because a school can have several campus pages, each with its own switch.
  /// This only controls what the page shows: the prices behind it stay public, as the price tables are.
  /// </summary>
  public class SchoolQuoteAccess
  {
    public required string PagePath { get; set; }
    public bool EmployeeOnly { get; set; }
    public string? UpdatedBy { get; set; }
    public DateTime UpdatedAt { get; set; }
  }
}
