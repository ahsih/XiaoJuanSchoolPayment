using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <inheritdoc />
    public partial class LibraryOrderChoices : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "Hidden",
                table: "StudentLibraryGrants",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "FirstGivableAt",
                table: "SchoolLibraryDocuments",
                type: "datetime(6)",
                nullable: true);

            // User decision 2026-12-05: each order chooses its files; only 规章制度, 新生手册 and 假期表 are ticked by default. Students of
            // open orders keep every file they see today: the other files of their school and campus become ticked choices.
            migrationBuilder.Sql(@"
INSERT INTO StudentLibraryGrants (Id, StudentApplicationId, DocumentId, GrantedByUserId, GrantedByName, GrantedAt, Hidden)
SELECT UUID(), a.Id, d.Id, NULL, '系统：改版前学生已能看到', UTC_TIMESTAMP(6), 0
FROM StudentApplications a
JOIN SchoolLibraryDocuments d ON d.SchoolId = a.SchoolId
WHERE (a.ContractSignedAt IS NOT NULL OR a.PublishedAt IS NOT NULL) AND a.SchoolPending = 0 AND a.Status <> '已取消'
  AND d.ArchivedAt IS NULL AND d.Visibility = 'Student' AND d.Category NOT IN ('规章制度', '新生手册', '假期表')
  AND (d.Campus IS NULL OR TRIM(d.Campus) = '' OR LOWER(TRIM(d.Campus)) = LOWER(TRIM(COALESCE(a.Campus, ''))))
  AND EXISTS (SELECT 1 FROM SchoolLibraryFileVersions v WHERE v.DocumentId = d.Id AND v.ReviewStatus = 'Approved')
  AND NOT EXISTS (SELECT 1 FROM StudentLibraryGrants g WHERE g.StudentApplicationId = a.Id AND g.DocumentId = d.Id);");

            // Files students can already get count as given: approving or unhiding them later must not keep them from open orders.
            migrationBuilder.Sql(@"
UPDATE SchoolLibraryDocuments d SET d.FirstGivableAt = UTC_TIMESTAMP(6)
WHERE d.ArchivedAt IS NULL AND d.Visibility = 'Student'
  AND EXISTS (SELECT 1 FROM SchoolLibraryFileVersions v WHERE v.DocumentId = d.Id AND v.ReviewStatus = 'Approved');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // The earlier rule shows every file of the school; unticked choices have no meaning there.
            migrationBuilder.Sql("DELETE FROM StudentLibraryGrants WHERE Hidden = 1;");

            migrationBuilder.DropColumn(
                name: "Hidden",
                table: "StudentLibraryGrants");

            migrationBuilder.DropColumn(
                name: "FirstGivableAt",
                table: "SchoolLibraryDocuments");
        }
    }
}
