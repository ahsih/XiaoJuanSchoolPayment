using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <summary>
    /// Library visibility gets three levels (user decision 2026-12-04). Until now "Internal" meant owner only and held commission
    /// files; it now means everyone in the company, so those files move to the new owner/管理/主顾问 level "Leads".
    /// </summary>
    public partial class LibraryVisibilityLevels : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE SchoolLibraryDocuments SET Visibility = 'Leads' WHERE Visibility = 'Internal';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE SchoolLibraryDocuments SET Visibility = 'Internal' WHERE Visibility = 'Leads';");
        }
    }
}
