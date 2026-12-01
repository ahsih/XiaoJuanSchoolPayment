using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace XiaoJuanSchoolPayment.Server.Migrations
{
    /// <inheritdoc />
    public partial class AddAssistantConsultantAndStudentOwners : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AssistantUserId",
                table: "StudentApplications",
                type: "varchar(255)",
                maxLength: 255,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "ConsultantUserId",
                table: "StudentApplications",
                type: "varchar(255)",
                maxLength: 255,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<bool>(
                name: "IsAssistantConsultant",
                table: "AspNetUsers",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateIndex(
                name: "IX_StudentApplications_AssistantUserId",
                table: "StudentApplications",
                column: "AssistantUserId");

            migrationBuilder.CreateIndex(
                name: "IX_StudentApplications_ConsultantUserId",
                table: "StudentApplications",
                column: "ConsultantUserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_StudentApplications_AssistantUserId",
                table: "StudentApplications");

            migrationBuilder.DropIndex(
                name: "IX_StudentApplications_ConsultantUserId",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "AssistantUserId",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "ConsultantUserId",
                table: "StudentApplications");

            migrationBuilder.DropColumn(
                name: "IsAssistantConsultant",
                table: "AspNetUsers");
        }
    }
}
