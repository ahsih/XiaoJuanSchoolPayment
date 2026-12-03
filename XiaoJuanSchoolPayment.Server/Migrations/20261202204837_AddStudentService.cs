using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddStudentService : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "PassportExpiry",
                table: "StudentProfiles",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PassportNumber",
                table: "StudentProfiles",
                type: "varchar(20)",
                maxLength: 20,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "ReferralFeeMode",
                table: "StudentProfiles",
                type: "varchar(10)",
                maxLength: 10,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<decimal>(
                name: "ReferralFeePercent",
                table: "StudentProfiles",
                type: "decimal(65,30)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ArrivalAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ArrivalFlight",
                table: "StudentApplications",
                type: "varchar(30)",
                maxLength: 30,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "ArrivedAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "BookingConfirmedAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "BookingConfirmedBy",
                table: "StudentApplications",
                type: "varchar(100)",
                maxLength: 100,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "BookingConfirmedText",
                table: "StudentApplications",
                type: "varchar(2000)",
                maxLength: 2000,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "CheckedAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CheckedByName",
                table: "StudentApplications",
                type: "varchar(256)",
                maxLength: 256,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "CheckedFlags",
                table: "StudentApplications",
                type: "varchar(1000)",
                maxLength: 1000,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "EntryQrPath",
                table: "StudentApplications",
                type: "varchar(500)",
                maxLength: 500,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "EntryQrUploadedAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FollowUpsJson",
                table: "StudentApplications",
                type: "longtext",
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<bool>(
                name: "HasReturnTicket",
                table: "StudentApplications",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "PickupNote",
                table: "StudentApplications",
                type: "varchar(1000)",
                maxLength: 1000,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "QuoteDifferenceReason",
                table: "StudentApplications",
                type: "varchar(300)",
                maxLength: 300,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<Guid>(
                name: "ReferralAgentId",
                table: "StudentApplications",
                type: "char(36)",
                nullable: true,
                collation: "ascii_general_ci");

            migrationBuilder.AddColumn<bool>(
                name: "SchoolPending",
                table: "StudentApplications",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "SimCarrier",
                table: "StudentApplications",
                type: "varchar(50)",
                maxLength: 50,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<DateTime>(
                name: "SimShippedAt",
                table: "StudentApplications",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SimTrackingNumber",
                table: "StudentApplications",
                type: "varchar(60)",
                maxLength: 60,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<decimal>(
                name: "SystemQuoteAmount",
                table: "StudentApplications",
                type: "decimal(18,2)",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ReferralAgents",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    Name = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Phone = table.Column<string>(type: "varchar(40)", maxLength: 40, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    WeChat = table.Column<string>(type: "varchar(60)", maxLength: 60, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    FeeMode = table.Column<string>(type: "varchar(10)", maxLength: 10, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    FeeAmount = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    FeePercent = table.Column<decimal>(type: "decimal(5,2)", nullable: true),
                    Note = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedByName = table.Column<string>(type: "varchar(256)", maxLength: 256, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    ArchivedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ReferralAgents", x => x.Id);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "StudentAccessLinks",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    StudentApplicationId = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    TokenHash = table.Column<string>(type: "varchar(64)", maxLength: 64, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    CreatedByName = table.Column<string>(type: "varchar(256)", maxLength: 256, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ExpiresAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    RevokedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    LastOpenedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StudentAccessLinks", x => x.Id);
                    table.ForeignKey(
                        name: "FK_StudentAccessLinks_StudentApplications_StudentApplicationId",
                        column: x => x.StudentApplicationId,
                        principalTable: "StudentApplications",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "StudentFeedbacks",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    StudentApplicationId = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    Category = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Message = table.Column<string>(type: "varchar(1000)", maxLength: 1000, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    Resolution = table.Column<string>(type: "varchar(1000)", maxLength: 1000, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ResolvedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    ResolvedByName = table.Column<string>(type: "varchar(256)", maxLength: 256, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StudentFeedbacks", x => x.Id);
                    table.ForeignKey(
                        name: "FK_StudentFeedbacks_StudentApplications_StudentApplicationId",
                        column: x => x.StudentApplicationId,
                        principalTable: "StudentApplications",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_StudentApplications_ReferralAgentId",
                table: "StudentApplications",
                column: "ReferralAgentId");

            migrationBuilder.CreateIndex(
                name: "IX_StudentAccessLinks_StudentApplicationId",
                table: "StudentAccessLinks",
                column: "StudentApplicationId");

            migrationBuilder.CreateIndex(
                name: "IX_StudentAccessLinks_TokenHash",
                table: "StudentAccessLinks",
                column: "TokenHash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_StudentFeedbacks_StudentApplicationId",
                table: "StudentFeedbacks",
                column: "StudentApplicationId");

            migrationBuilder.AddForeignKey(
                name: "FK_StudentApplications_ReferralAgents_ReferralAgentId",
                table: "StudentApplications",
                column: "ReferralAgentId",
                principalTable: "ReferralAgents",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_StudentApplications_ReferralAgents_ReferralAgentId",
                table: "StudentApplications");

            migrationBuilder.DropTable(
                name: "ReferralAgents");

            migrationBuilder.DropTable(
                name: "StudentAccessLinks");

            migrationBuilder.DropTable(
                name: "StudentFeedbacks");

            migrationBuilder.DropIndex(
                name: "IX_StudentApplications_ReferralAgentId",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "PassportExpiry",
                table: "StudentProfiles");

            migrationBuilder.DropColumn(
                name: "PassportNumber",
                table: "StudentProfiles");

            migrationBuilder.DropColumn(
                name: "ReferralFeeMode",
                table: "StudentProfiles");

            migrationBuilder.DropColumn(
                name: "ReferralFeePercent",
                table: "StudentProfiles");

            migrationBuilder.DropColumn(
                name: "ArrivalAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "ArrivalFlight",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "ArrivedAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "BookingConfirmedAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "BookingConfirmedBy",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "BookingConfirmedText",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "CheckedAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "CheckedByName",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "CheckedFlags",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "EntryQrPath",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "EntryQrUploadedAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "FollowUpsJson",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "HasReturnTicket",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "PickupNote",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "QuoteDifferenceReason",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "ReferralAgentId",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "SchoolPending",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "SimCarrier",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "SimShippedAt",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "SimTrackingNumber",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "SystemQuoteAmount",
                table: "StudentApplications");
        }
    }
}
