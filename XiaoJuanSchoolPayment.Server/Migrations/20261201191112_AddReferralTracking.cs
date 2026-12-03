using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddReferralTracking : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ReferralCode",
                table: "StudentProfiles",
                type: "varchar(16)",
                maxLength: 16,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "ReferralFeePaidAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReferralFeePaidByName",
                table: "StudentApplications",
                type: "varchar(256)",
                maxLength: 256,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<Guid>(
                name: "ReferredByProfileId",
                table: "AspNetUsers",
                type: "char(36)",
                nullable: true,
                collation: "ascii_general_ci");

            migrationBuilder.CreateIndex(
                name: "IX_StudentProfiles_ReferralCode",
                table: "StudentProfiles",
                column: "ReferralCode",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_StudentProfiles_ReferralCode",
                table: "StudentProfiles");

            migrationBuilder.DropColumn(
                name: "ReferralCode",
                table: "StudentProfiles");

            migrationBuilder.DropColumn(
                name: "ReferralFeePaidAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "ReferralFeePaidByName",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "ReferredByProfileId",
                table: "AspNetUsers");
        }
    }
}
