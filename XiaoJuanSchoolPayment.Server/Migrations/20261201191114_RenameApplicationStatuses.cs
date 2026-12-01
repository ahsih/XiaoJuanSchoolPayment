using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <summary>
    /// Order statuses renamed (user decision 2026-12-01): 资料准备 → 已注册, 已提交学校 → 等待学校审核, 已收到录取通知书 → 已发入学通知.
    /// Published snapshots keep the old words in JSON; the server maps them when it reads (StudentApplicationsController.CurrentStatus).
    /// Change-log rows keep the names they were written with.
    /// </summary>
    public partial class RenameApplicationStatuses : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE `StudentApplications` SET `Status` = '已注册' WHERE `Status` = '资料准备';");
            migrationBuilder.Sql("UPDATE `StudentApplications` SET `Status` = '等待学校审核' WHERE `Status` = '已提交学校';");
            migrationBuilder.Sql("UPDATE `StudentApplications` SET `Status` = '已发入学通知' WHERE `Status` = '已收到录取通知书';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE `StudentApplications` SET `Status` = '资料准备' WHERE `Status` = '已注册';");
            migrationBuilder.Sql("UPDATE `StudentApplications` SET `Status` = '已收到录取通知书' WHERE `Status` = '已发入学通知';");
            migrationBuilder.Sql("UPDATE `StudentApplications` SET `Status` = '等待学校审核' WHERE `Status` = '已签合同';");
        }
    }
}
