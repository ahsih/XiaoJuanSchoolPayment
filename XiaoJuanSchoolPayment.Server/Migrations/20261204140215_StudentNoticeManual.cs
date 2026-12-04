using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <inheritdoc />
    public partial class StudentNoticeManual : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "QuietPublish",
                table: "StudentApplications");

            migrationBuilder.AddColumn<string>(
                name: "StudentNoticeBaseJson",
                table: "StudentApplications",
                type: "longtext",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "StudentNoticeExtraJson",
                table: "StudentApplications",
                type: "longtext",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "StudentNoticeSentAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "StudentNoticeSentByName",
                table: "StudentApplications",
                type: "varchar(256)",
                maxLength: 256,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "StudentNoticeSentHow",
                table: "StudentApplications",
                type: "varchar(100)",
                maxLength: 100,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "StudentNoticeSince",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "StudentNoticeBaseJson",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "StudentNoticeExtraJson",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "StudentNoticeSentAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "StudentNoticeSentByName",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "StudentNoticeSentHow",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "StudentNoticeSince",
                table: "StudentApplications");

            migrationBuilder.AddColumn<bool>(
                name: "QuietPublish",
                table: "StudentApplications",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);
        }
    }
}
