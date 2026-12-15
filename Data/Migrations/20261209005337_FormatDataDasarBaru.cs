using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OperatingProfit.Web.Data.Migrations
{
    /// <inheritdoc />
    public partial class FormatDataDasarBaru : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "FixedRates",
                table: "DatasetMonths",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "[]");

            migrationBuilder.AddColumn<double>(
                name: "FxYen",
                table: "DatasetMonths",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<string>(
                name: "Category",
                table: "CostRows",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<double>(
                name: "Depreciation",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "DomTrans",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "DseFixedTotal",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "DseOthers",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "ExportCharge",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<string>(
                name: "FixedDetail",
                table: "CostRows",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "[]");

            migrationBuilder.AddColumn<double>(
                name: "HeadOffice",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "ImportCharge",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "IncDecFixed",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "IndirectLabor",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "Logistic",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "MatLocal",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "MatOthers",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "Moh",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "Moulding",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "PriceUsd",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<string>(
                name: "ProductLine",
                table: "CostRows",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<double>(
                name: "Royalty",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<string>(
                name: "RoyaltyType",
                table: "CostRows",
                type: "nvarchar(8)",
                maxLength: 8,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<double>(
                name: "SalesPromo",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "Spoilage",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "Sut",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);

            migrationBuilder.AddColumn<double>(
                name: "Warranty",
                table: "CostRows",
                type: "float",
                nullable: false,
                defaultValue: 0.0);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FixedRates",
                table: "DatasetMonths");

            migrationBuilder.DropColumn(
                name: "FxYen",
                table: "DatasetMonths");

            migrationBuilder.DropColumn(
                name: "Category",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "Depreciation",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "DomTrans",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "DseFixedTotal",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "DseOthers",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "ExportCharge",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "FixedDetail",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "HeadOffice",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "ImportCharge",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "IncDecFixed",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "IndirectLabor",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "Logistic",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "MatLocal",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "MatOthers",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "Moh",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "Moulding",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "PriceUsd",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "ProductLine",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "Royalty",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "RoyaltyType",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "SalesPromo",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "Spoilage",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "Sut",
                table: "CostRows");

            migrationBuilder.DropColumn(
                name: "Warranty",
                table: "CostRows");
        }
    }
}
