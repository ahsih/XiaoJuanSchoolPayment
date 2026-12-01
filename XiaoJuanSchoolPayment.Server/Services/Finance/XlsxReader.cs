using System.Globalization;
using System.IO.Compression;
using System.Xml.Linq;

namespace XiaoJuanSchoolPayment.Server.Services.Finance
{
  /// <summary>
  /// Reads the cell text of an .xlsx workbook without any extra package (the finance spreadsheet import): sheet names, rows and cells
  /// as strings, shared or inline strings resolved. Formulas give their cached value. Numbers stay as Excel writes them.
  /// </summary>
  public sealed class XlsxReader
  {
    private static readonly XNamespace Main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    private static readonly XNamespace Rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    private static readonly XNamespace PackageRel = "http://schemas.openxmlformats.org/package/2006/relationships";
    private readonly Dictionary<string, List<string?[]>> _sheets = new();

    public XlsxReader(Stream stream)
    {
      using var zip = new ZipArchive(stream, ZipArchiveMode.Read, leaveOpen: true);
      var shared = new List<string>();
      var sharedEntry = zip.GetEntry("xl/sharedStrings.xml");
      if (sharedEntry != null)
      {
        using var s = sharedEntry.Open();
        shared.AddRange(XDocument.Load(s).Root!.Elements(Main + "si").Select(si => string.Concat(si.Descendants(Main + "t").Select(t => t.Value))));
      }
      XDocument workbook, rels;
      using (var w = zip.GetEntry("xl/workbook.xml")!.Open()) workbook = XDocument.Load(w);
      using (var r = zip.GetEntry("xl/_rels/workbook.xml.rels")!.Open()) rels = XDocument.Load(r);
      var targets = rels.Root!.Elements(PackageRel + "Relationship").ToDictionary(x => (string)x.Attribute("Id")!, x => (string)x.Attribute("Target")!);
      foreach (var sheet in workbook.Root!.Element(Main + "sheets")!.Elements(Main + "sheet"))
      {
        var name = (string)sheet.Attribute("name")!;
        var target = targets[(string)sheet.Attribute(Rel + "id")!].TrimStart('/');
        var path = target.StartsWith("xl/") ? target : "xl/" + target;
        var entry = zip.GetEntry(path);
        if (entry == null) continue;
        using var s = entry.Open();
        _sheets[name] = ReadRows(XDocument.Load(s), shared);
      }
    }

    public IReadOnlyCollection<string> SheetNames => _sheets.Keys;

    /// <summary>Rows of a sheet (index 0 = spreadsheet row 1), or empty when the sheet is missing.</summary>
    public IReadOnlyList<string?[]> Rows(string sheet) => _sheets.TryGetValue(sheet, out var rows) ? rows : Array.Empty<string?[]>();

    private static List<string?[]> ReadRows(XDocument doc, List<string> shared)
    {
      var result = new List<string?[]>();
      foreach (var row in doc.Descendants(Main + "row"))
      {
        var index = int.Parse((string)row.Attribute("r")!, CultureInfo.InvariantCulture) - 1;
        var cells = new Dictionary<int, string?>();
        foreach (var c in row.Elements(Main + "c"))
        {
          var column = Column((string)c.Attribute("r")!);
          var type = (string?)c.Attribute("t");
          string? value = type switch
          {
            "s" => int.TryParse(c.Element(Main + "v")?.Value, out var i) && i < shared.Count ? shared[i] : null,
            "inlineStr" => string.Concat(c.Descendants(Main + "t").Select(t => t.Value)),
            _ => c.Element(Main + "v")?.Value,
          };
          if (!string.IsNullOrEmpty(value)) cells[column] = value.Trim();
        }
        while (result.Count < index) result.Add(Array.Empty<string?>());
        var array = new string?[cells.Count == 0 ? 0 : cells.Keys.Max() + 1];
        foreach (var (k, v) in cells) array[k] = v;
        result.Add(array);
      }
      return result;
    }

    private static int Column(string reference)
    {
      var n = 0;
      foreach (var ch in reference.TakeWhile(char.IsLetter)) n = n * 26 + (char.ToUpperInvariant(ch) - 'A' + 1);
      return n - 1;
    }

    public static string? Cell(string?[] row, int index) => index < row.Length ? row[index] : null;

    public static decimal? Number(string?[] row, int index) =>
      decimal.TryParse(Cell(row, index), NumberStyles.Float, CultureInfo.InvariantCulture, out var value) ? value : null;

    /// <summary>An Excel date serial (46211) or a written date (2026-07-09, 2026/7/9, 2026年7月9日).</summary>
    public static DateTime? Date(string?[] row, int index)
    {
      var text = Cell(row, index);
      if (string.IsNullOrWhiteSpace(text)) return null;
      if (double.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out var serial) && serial > 20000 && serial < 80000)
      {
        return DateTime.FromOADate(serial).Date;
      }
      var normalized = text.Replace("年", "-").Replace("月", "-").Replace("日", "").Replace("/", "-").Replace(".", "-");
      return DateTime.TryParseExact(normalized, new[] { "yyyy-M-d", "yyyy-MM-dd" }, CultureInfo.InvariantCulture, DateTimeStyles.None, out var date) ? date : null;
    }
  }
}
