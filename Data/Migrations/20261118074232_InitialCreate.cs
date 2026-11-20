using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OperatingProfit.Web.Data.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Datasets",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    FileName = table.Column<string>(type: "nvarchar(260)", maxLength: 260, nullable: false),
                    FileHash = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    UploadedBy = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    UploadedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    HasErrors = table.Column<bool>(type: "bit", nullable: false),
                    ModelCount = table.Column<int>(type: "int", nullable: false),
                    RowCount = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Datasets", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "CostRows",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DatasetId = table.Column<int>(type: "int", nullable: false),
                    MonthNo = table.Column<int>(type: "int", nullable: false),
                    SourceRow = table.Column<int>(type: "int", nullable: false),
                    ModelCode = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    UnitType = table.Column<string>(type: "nvarchar(8)", maxLength: 8, nullable: false),
                    ProductKey = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    GroupCode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: true),
                    Series = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    Customer = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: false),
                    Region = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    IsService = table.Column<bool>(type: "bit", nullable: false),
                    Qty = table.Column<double>(type: "float", nullable: false),
                    Price = table.Column<double>(type: "float", nullable: false),
                    MatUsd = table.Column<double>(type: "float", nullable: false),
                    ImportRatio = table.Column<double>(type: "float", nullable: false),
                    Material = table.Column<double>(type: "float", nullable: false),
                    Dse = table.Column<double>(type: "float", nullable: false),
                    Labor = table.Column<double>(type: "float", nullable: false),
                    FixedOther = table.Column<double>(type: "float", nullable: false),
                    OpUnit = table.Column<double>(type: "float", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CostRows", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CostRows_Datasets_DatasetId",
                        column: x => x.DatasetId,
                        principalTable: "Datasets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "DatasetIssues",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DatasetId = table.Column<int>(type: "int", nullable: false),
                    Severity = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    Code = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    Message = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    MonthNo = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DatasetIssues", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DatasetIssues_Datasets_DatasetId",
                        column: x => x.DatasetId,
                        principalTable: "Datasets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "DatasetMonths",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DatasetId = table.Column<int>(type: "int", nullable: false),
                    MonthNo = table.Column<int>(type: "int", nullable: false),
                    FxBase = table.Column<double>(type: "float", nullable: false),
                    ImportRatio = table.Column<double>(type: "float", nullable: false),
                    TotalQty = table.Column<double>(type: "float", nullable: false),
                    TotalSales = table.Column<double>(type: "float", nullable: false),
                    TotalOp = table.Column<double>(type: "float", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DatasetMonths", x => x.Id);
                    table.ForeignKey(
                        name: "FK_DatasetMonths_Datasets_DatasetId",
                        column: x => x.DatasetId,
                        principalTable: "Datasets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SimulationRuns",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    DatasetId = table.Column<int>(type: "int", nullable: false),
                    Number = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    CreatedBy = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    MonthStart = table.Column<int>(type: "int", nullable: false),
                    MonthEnd = table.Column<int>(type: "int", nullable: false),
                    FxGlobal = table.Column<double>(type: "float", nullable: true),
                    ChangedProducts = table.Column<int>(type: "int", nullable: false),
                    SalesBase = table.Column<double>(type: "float", nullable: false),
                    SalesSim = table.Column<double>(type: "float", nullable: false),
                    OpBase = table.Column<double>(type: "float", nullable: false),
                    OpSim = table.Column<double>(type: "float", nullable: false),
                    ParametersJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ResultJson = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SimulationRuns", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SimulationRuns_Datasets_DatasetId",
                        column: x => x.DatasetId,
                        principalTable: "Datasets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CostRows_DatasetId_MonthNo",
                table: "CostRows",
                columns: new[] { "DatasetId", "MonthNo" });

            migrationBuilder.CreateIndex(
                name: "IX_DatasetIssues_DatasetId",
                table: "DatasetIssues",
                column: "DatasetId");

            migrationBuilder.CreateIndex(
                name: "IX_DatasetMonths_DatasetId_MonthNo",
                table: "DatasetMonths",
                columns: new[] { "DatasetId", "MonthNo" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SimulationRuns_CreatedAt",
                table: "SimulationRuns",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_SimulationRuns_DatasetId",
                table: "SimulationRuns",
                column: "DatasetId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CostRows");

            migrationBuilder.DropTable(
                name: "DatasetIssues");

            migrationBuilder.DropTable(
                name: "DatasetMonths");

            migrationBuilder.DropTable(
                name: "SimulationRuns");

            migrationBuilder.DropTable(
                name: "Datasets");
        }
    }
}
