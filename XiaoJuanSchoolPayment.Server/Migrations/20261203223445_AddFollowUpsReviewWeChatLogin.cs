using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddFollowUpsReviewWeChatLogin : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "DepartureAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "QuietPublish",
                table: "StudentApplications",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<DateTime>(
                name: "SocialReviewCheckedAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SocialReviewCheckedBy",
                table: "StudentApplications",
                type: "varchar(256)",
                maxLength: 256,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "SocialReviewLink",
                table: "StudentApplications",
                type: "varchar(500)",
                maxLength: 500,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "SocialReviewPostedAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "SocialReviewRewarded",
                table: "StudentApplications",
                type: "tinyint(1)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "WeChatBindCodeExpiresAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "WeChatBindCodeHash",
                table: "StudentApplications",
                type: "varchar(64)",
                maxLength: 64,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "WeChatLoginOpenId",
                table: "AspNetUsers",
                type: "varchar(64)",
                maxLength: 64,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_StudentApplications_WeChatBindCodeHash",
                table: "StudentApplications",
                column: "WeChatBindCodeHash");

            migrationBuilder.CreateIndex(
                name: "IX_AspNetUsers_WeChatLoginOpenId",
                table: "AspNetUsers",
                column: "WeChatLoginOpenId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_StudentApplications_WeChatBindCodeHash",
                table: "StudentApplications");

            migrationBuilder.DropIndex(
                name: "IX_AspNetUsers_WeChatLoginOpenId",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "DepartureAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "QuietPublish",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "SocialReviewCheckedAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "SocialReviewCheckedBy",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "SocialReviewLink",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "SocialReviewPostedAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "SocialReviewRewarded",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "WeChatBindCodeExpiresAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "WeChatBindCodeHash",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "WeChatLoginOpenId",
                table: "AspNetUsers");
        }
    }
}
