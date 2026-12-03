using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddDirectPayAndProofs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "DepositException",
                table: "StudentRefunds",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "Kind",
                table: "StudentRefunds",
                type: "varchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "其他")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "ProofContentType",
                table: "StudentRefunds",
                type: "varchar(100)",
                maxLength: 100,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "ProofFileName",
                table: "StudentRefunds",
                type: "varchar(255)",
                maxLength: 255,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "ProofFilePath",
                table: "StudentRefunds",
                type: "varchar(500)",
                maxLength: 500,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<decimal>(
                name: "CnyAmount",
                table: "StudentPayments",
                type: "decimal(18,2)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FileSha256",
                table: "StudentPayments",
                type: "varchar(64)",
                maxLength: 64,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<bool>(
                name: "PaidToSchool",
                table: "StudentPayments",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<Guid>(
                name: "PaymentGroupId",
                table: "StudentPayments",
                type: "char(36)",
                nullable: true,
                collation: "ascii_general_ci");

            migrationBuilder.AddColumn<DateTime>(
                name: "RateDate",
                table: "StudentPayments",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RateSource",
                table: "StudentPayments",
                type: "varchar(50)",
                maxLength: 50,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "Warning",
                table: "StudentPayments",
                type: "varchar(500)",
                maxLength: 500,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "ProofContentType",
                table: "SchoolPayments",
                type: "varchar(100)",
                maxLength: 100,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "ProofFileName",
                table: "SchoolPayments",
                type: "varchar(255)",
                maxLength: 255,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "ProofFilePath",
                table: "SchoolPayments",
                type: "varchar(500)",
                maxLength: 500,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "FileSha256",
                table: "OnlineOrderPayments",
                type: "varchar(64)",
                maxLength: 64,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "Warning",
                table: "OnlineOrderPayments",
                type: "varchar(500)",
                maxLength: 500,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<Guid>(
                name: "SchoolCommissionReceiptId",
                table: "FinanceBalanceUses",
                type: "char(36)",
                nullable: true,
                collation: "ascii_general_ci");

            migrationBuilder.CreateTable(
                name: "SchoolCommissionReceipts",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    Holder = table.Column<string>(type: "varchar(150)", maxLength: 150, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    CurrencyCode = table.Column<string>(type: "varchar(10)", maxLength: 10, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CnyAmount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    ReceivedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    Account = table.Column<string>(type: "varchar(150)", maxLength: 150, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Note = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    LedgerEntryId = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci"),
                    ProofFileName = table.Column<string>(type: "varchar(255)", maxLength: 255, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ProofFilePath = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ProofContentType = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedByName = table.Column<string>(type: "varchar(256)", maxLength: 256, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SchoolCommissionReceipts", x => x.Id);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "SchoolHeldCommissions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    StudentApplicationId = table.Column<Guid>(type: "char(36)", nullable: false, collation: "ascii_general_ci"),
                    Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    CurrencyCode = table.Column<string>(type: "varchar(10)", maxLength: 10, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Note = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Status = table.Column<string>(type: "varchar(20)", maxLength: 20, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    CnyAmount = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    RateDate = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    FinanceBalanceId = table.Column<Guid>(type: "char(36)", nullable: true, collation: "ascii_general_ci"),
                    SubmittedByUserId = table.Column<string>(type: "varchar(450)", maxLength: 450, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    SubmittedByName = table.Column<string>(type: "varchar(256)", maxLength: 256, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    SubmittedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    ReviewedByName = table.Column<string>(type: "varchar(256)", maxLength: 256, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    ReviewedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    ReviewNote = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true)
                        .Annotation("MySql:CharSet", "utf8mb4")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SchoolHeldCommissions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SchoolHeldCommissions_StudentApplications_StudentApplication~",
                        column: x => x.StudentApplicationId,
                        principalTable: "StudentApplications",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_StudentPayments_FileSha256",
                table: "StudentPayments",
                column: "FileSha256");

            migrationBuilder.CreateIndex(
                name: "IX_StudentPayments_PaymentGroupId",
                table: "StudentPayments",
                column: "PaymentGroupId");

            migrationBuilder.CreateIndex(
                name: "IX_OnlineOrderPayments_FileSha256",
                table: "OnlineOrderPayments",
                column: "FileSha256");

            migrationBuilder.CreateIndex(
                name: "IX_SchoolCommissionReceipts_Holder_ReceivedAt",
                table: "SchoolCommissionReceipts",
                columns: new[] { "Holder", "ReceivedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_SchoolHeldCommissions_Status_SubmittedAt",
                table: "SchoolHeldCommissions",
                columns: new[] { "Status", "SubmittedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_SchoolHeldCommissions_StudentApplicationId",
                table: "SchoolHeldCommissions",
                column: "StudentApplicationId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SchoolCommissionReceipts");

            migrationBuilder.DropTable(
                name: "SchoolHeldCommissions");

            migrationBuilder.DropIndex(
                name: "IX_StudentPayments_FileSha256",
                table: "StudentPayments");

            migrationBuilder.DropIndex(
                name: "IX_StudentPayments_PaymentGroupId",
                table: "StudentPayments");

            migrationBuilder.DropIndex(
                name: "IX_OnlineOrderPayments_FileSha256",
                table: "OnlineOrderPayments");

            migrationBuilder.DropColumn(
                name: "DepositException",
                table: "StudentRefunds");

            migrationBuilder.DropColumn(
                name: "Kind",
                table: "StudentRefunds");

            migrationBuilder.DropColumn(
                name: "ProofContentType",
                table: "StudentRefunds");

            migrationBuilder.DropColumn(
                name: "ProofFileName",
                table: "StudentRefunds");

            migrationBuilder.DropColumn(
                name: "ProofFilePath",
                table: "StudentRefunds");

            migrationBuilder.DropColumn(
                name: "CnyAmount",
                table: "StudentPayments");

            migrationBuilder.DropColumn(
                name: "FileSha256",
                table: "StudentPayments");

            migrationBuilder.DropColumn(
                name: "PaidToSchool",
                table: "StudentPayments");

            migrationBuilder.DropColumn(
                name: "PaymentGroupId",
                table: "StudentPayments");

            migrationBuilder.DropColumn(
                name: "RateDate",
                table: "StudentPayments");

            migrationBuilder.DropColumn(
                name: "RateSource",
                table: "StudentPayments");

            migrationBuilder.DropColumn(
                name: "Warning",
                table: "StudentPayments");

            migrationBuilder.DropColumn(
                name: "ProofContentType",
                table: "SchoolPayments");

            migrationBuilder.DropColumn(
                name: "ProofFileName",
                table: "SchoolPayments");

            migrationBuilder.DropColumn(
                name: "ProofFilePath",
                table: "SchoolPayments");

            migrationBuilder.DropColumn(
                name: "FileSha256",
                table: "OnlineOrderPayments");

            migrationBuilder.DropColumn(
                name: "Warning",
                table: "OnlineOrderPayments");

            migrationBuilder.DropColumn(
                name: "SchoolCommissionReceiptId",
                table: "FinanceBalanceUses");
        }
    }
}
