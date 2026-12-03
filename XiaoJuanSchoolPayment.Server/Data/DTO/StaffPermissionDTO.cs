namespace XiaoJuanSchoolPayment.Server.Data.DTO
{
  public class StaffSchoolPermissionDTO
  {
    public Guid SchoolId { get; set; }
    public string SchoolName { get; set; } = string.Empty;
    public bool SchoolContent { get; set; }
    public bool Pricing { get; set; }
    public bool QuoteImage { get; set; }
    public bool Media { get; set; }
    public bool Students { get; set; }
  }

  public class StaffPermissionUserDTO
  {
    public string UserId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Account { get; set; } = string.Empty;
    public string EmployeeType { get; set; } = "Consultant";
    public bool CanPublish { get; set; }
    public bool Active { get; set; } = true;
    public DateTime? DeactivatedAt { get; set; }
    public string? DeactivatedBy { get; set; }
    /// <summary>Money rights the owner opened to this employee (user decision 2026-12-03); the owner sets them.</summary>
    public bool CanConfirmReceipts { get; set; }
    public bool CanPaySchools { get; set; }
    public bool CanConfirmRefunds { get; set; }
    public IList<StaffSchoolPermissionDTO> Schools { get; set; } = [];
  }

  public class UpdateStaffPermissionsDTO
  {
    public IList<StaffSchoolPermissionDTO> Schools { get; set; } = [];
  }

  /// <summary>One employee account in the student-record pickers. EmployeeType: Admin, Manager, Consultant or Assistant.</summary>
  public class EmployeeDirectoryEntryDTO
  {
    public string UserId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string EmployeeType { get; set; } = "Consultant";
    public bool Active { get; set; } = true;
  }

  public class UpdateEmployeeActiveDTO
  {
    public bool Active { get; set; }
  }

  public class UpdateEmployeeTypeDTO
  {
    public string EmployeeType { get; set; } = "Consultant";
  }
}
