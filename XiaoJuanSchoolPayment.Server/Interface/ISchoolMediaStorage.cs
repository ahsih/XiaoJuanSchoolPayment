namespace XiaoJuanSchoolPayment.Server.Interface;

public interface ISchoolMediaStorage
{
  bool Enabled { get; }
  bool UsesRedirectDelivery { get; }
  string BuildObjectKey(Guid schoolId, string storedFileName);
  /// <summary>Object key of a school library file (see docs/agents/school-library.md).</summary>
  string BuildLibraryObjectKey(Guid schoolId, string storedFileName);
  /// <summary>Uploads a private object with no-store caching (school library files).</summary>
  Task UploadPrivateAsync(string objectKey, Stream content, long contentLength, string contentType, CancellationToken cancellationToken);
  bool IsCosObjectKey(string path);
  Task UploadAsync(
    string objectKey,
    Stream content,
    long contentLength,
    string contentType,
    CancellationToken cancellationToken);
  Task DeleteAsync(string objectKey, CancellationToken cancellationToken);
  string CreateSignedReadUrl(string objectKey, string httpMethod);
  string CreatePreviewUrl(Guid mediaId);
  bool IsValidPreviewToken(Guid mediaId, long expires, string signature);
}
