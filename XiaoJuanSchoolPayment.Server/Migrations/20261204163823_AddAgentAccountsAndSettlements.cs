using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddAgentAccountsAndSettlements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsAgentStaff",
                table: "InvitationCodes",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "ReferralAgentId",
                table: "InvitationCodes",
                type: "char(36)",
                nullable: true,
                collation: "ascii_general_ci");

            migrationBuilder.AddColumn<bool>(
                name: "IsAgentStaff",
                table: "AspNetUsers",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "ReferralAgentId",
                table: "AspNetUsers",
                type: "char(36)",
                nullable: true,
                collation: "ascii_general_ci");

            migrationBuilder.CreateTable(
                name: "AgentSettlements",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    ReferralAgentId = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    PaidOn = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    Method = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    Note = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ProofFileName = table.Column<string>(type: "varchar(255)", maxLength: 255, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ProofFilePath = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ProofContentType = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedByUserId = table.Column<string>(type: "varchar(450)", maxLength: 450, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedByName = table.Column<string>(type: "varchar(256)", maxLength: 256, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AgentSettlements", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AgentSettlements_ReferralAgents_ReferralAgentId",
                        column: x => x.ReferralAgentId,
                        principalTable: "ReferralAgents",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "AgentSettlementLines",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    AgentSettlementId = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    StudentApplicationId = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    IsOpening = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    LedgerEntryId = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AgentSettlementLines", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AgentSettlementLines_AgentSettlements_AgentSettlementId",
                        column: x => x.AgentSettlementId,
                        principalTable: "AgentSettlements",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_AgentSettlementLines_StudentApplications_StudentApplicationId",
                        column: x => x.StudentApplicationId,
                        principalTable: "StudentApplications",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_AspNetUsers_ReferralAgentId",
                table: "AspNetUsers",
                column: "ReferralAgentId");

            migrationBuilder.CreateIndex(
                name: "IX_AgentSettlementLines_AgentSettlementId",
                table: "AgentSettlementLines",
                column: "AgentSettlementId");

            migrationBuilder.CreateIndex(
                name: "IX_AgentSettlementLines_StudentApplicationId",
                table: "AgentSettlementLines",
                column: "StudentApplicationId");

            migrationBuilder.CreateIndex(
                name: "IX_AgentSettlements_ReferralAgentId_PaidOn",
                table: "AgentSettlements",
                columns: new[] { "ReferralAgentId", "PaidOn" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AgentSettlementLines");

            migrationBuilder.DropTable(
                name: "AgentSettlements");

            migrationBuilder.DropIndex(
                name: "IX_AspNetUsers_ReferralAgentId",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "IsAgentStaff",
                table: "InvitationCodes");

            migrationBuilder.DropColumn(
                name: "ReferralAgentId",
                table: "InvitationCodes");

            migrationBuilder.DropColumn(
                name: "IsAgentStaff",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "ReferralAgentId",
                table: "AspNetUsers");
        }
    }
}
