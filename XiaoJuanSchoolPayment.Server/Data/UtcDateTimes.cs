using System.Reflection;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using XiaoJuanSchoolPayment.Server.Data.Models;

namespace XiaoJuanSchoolPayment.Server.Data
{
  /// <summary>
  /// Every DateTime column is a UTC instant written with <c>DateTime.UtcNow</c>, unless its property carries
  /// <see cref="WallClockTimeAttribute"/>. MySQL keeps no time zone, so EF Core reads values back with
  /// <c>DateTimeKind.Unspecified</c> and System.Text.Json then writes them without a <c>Z</c>; browsers read such a string as
  /// their own local time, and staff in China saw every time 8 hours early. This reads UTC columns back as
  /// <c>DateTimeKind.Utc</c>, so the API writes <c>...Z</c> and the browser shows China time. Wall-clock columns are left
  /// as they are, without a zone. Storage is unchanged and needs no migration.
  /// </summary>
  public static class UtcDateTimes
  {
    private static readonly ValueConverter<DateTime, DateTime> Converter = new(
      value => value.Kind == DateTimeKind.Local ? value.ToUniversalTime() : value,
      value => DateTime.SpecifyKind(value, DateTimeKind.Utc));

    public static void Apply(ModelBuilder builder)
    {
      foreach (var entityType in builder.Model.GetEntityTypes())
      {
        foreach (var property in entityType.GetProperties())
        {
          if (property.ClrType != typeof(DateTime) && property.ClrType != typeof(DateTime?)) continue;
          if (property.GetValueConverter() != null) continue;
          var member = (MemberInfo?)property.PropertyInfo ?? property.FieldInfo;
          if (member?.GetCustomAttribute<WallClockTimeAttribute>() != null) continue;
          property.SetValueConverter(Converter);
        }
      }
    }

    /// <summary>The same value marked as UTC, for a UTC instant that did not come straight from a tracked entity.</summary>
    public static DateTime AsUtc(DateTime value) => value.Kind == DateTimeKind.Unspecified ? DateTime.SpecifyKind(value, DateTimeKind.Utc) : value;

    public static DateTime? AsUtc(DateTime? value) => value is DateTime at ? AsUtc(at) : null;
  }
}
