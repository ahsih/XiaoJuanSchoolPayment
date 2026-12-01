using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddOrderHoldUntil : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "HoldUntil",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            // 保留/延期 becomes 保留 (user decision 2026-12-01): 改期 is now a logged start-date change. Existing holds get no
            // expiry date; the to-do list asks for one.
            migrationBuilder.Sql("UPDATE StudentApplications SET Status = '保留' WHERE Status = '保留/延期';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE StudentApplications SET Status = '保留/延期' WHERE Status = '保留';");
            migrationBuilder.DropColumn(
                name: "HoldUntil",
                table: "StudentApplications");
        }
    }
}
