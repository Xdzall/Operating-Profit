using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OperatingProfit.Web.Data.Migrations
{
    /// <inheritdoc />
    public partial class LoginLineDanDataSimulasi : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "CreatedById",
                table: "SimulationRuns",
                type: "int",
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "FileName",
                table: "Datasets",
                type: "nvarchar(600)",
                maxLength: 600,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(260)",
                oldMaxLength: 260);

            migrationBuilder.AddColumn<int>(
                name: "FileCount",
                table: "Datasets",
                type: "int",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.AddColumn<string>(
                name: "Lines",
                table: "Datasets",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Source",
                table: "Datasets",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Upload");

            migrationBuilder.AddColumn<int>(
                name: "SourceRunId",
                table: "Datasets",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "FixedTotal",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<int>(
                name: "SourcePart",
                table: "CostRows",
                type: "int",
                nullable: false,
                defaultValue: 1);

            // Data lama: fixed non-labor total = qty dasar x fixed per unit (rumus OP tidak berubah).
            migrationBuilder.Sql("UPDATE CostRows SET FixedTotal = Qty * FixedOther;");
            migrationBuilder.Sql(@"UPDATE d SET Lines = CASE
    WHEN EXISTS (SELECT 1 FROM CostRows r WHERE r.DatasetId = d.Id AND r.UnitType = 'CU')
     AND EXISTS (SELECT 1 FROM CostRows r WHERE r.DatasetId = d.Id AND r.UnitType = 'CS') THEN 'CU + CS'
    WHEN EXISTS (SELECT 1 FROM CostRows r WHERE r.DatasetId = d.Id AND r.UnitType = 'CU') THEN 'CU'
    WHEN EXISTS (SELECT 1 FROM CostRows r WHERE r.DatasetId = d.Id AND r.UnitType = 'CS') THEN 'CS'
    ELSE '' END
FROM Datasets d;");

            migrationBuilder.CreateTable(
                name: "Users",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserName = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    DisplayName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Role = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    PasswordHash = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    SecurityStamp = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    MustChangePassword = table.Column<bool>(type: "bit", nullable: false),
                    FailedLogins = table.Column<int>(type: "int", nullable: false),
                    LockoutEnd = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedBy = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    LastLoginAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Users", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Users_UserName",
                table: "Users",
                column: "UserName",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Users");

            migrationBuilder.DropColumn(
                name: "CreatedById",
                table: "SimulationRuns");

            migrationBuilder.DropColumn(
                name: "FileCount",
                table: "Datasets");

            migrationBuilder.DropColumn(
                name: "Lines",
                table: "Datasets");

            migrationBuilder.DropColumn(
                name: "Source",
                table: "Datasets");

            migrationBuilder.DropColumn(
                name: "SourceRunId",
                table: "Datasets");

            migrationBuilder.DropColumn(
                name: "FixedTotal",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "SourcePart",
                table: "CostRows");

            migrationBuilder.AlterColumn<string>(
                name: "FileName",
                table: "Datasets",
                type: "nvarchar(260)",
                maxLength: 260,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(600)",
                oldMaxLength: 600);
        }
    }
}
