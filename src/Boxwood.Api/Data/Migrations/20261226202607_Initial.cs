using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Boxwood.Api.Data.Migrations;

/// <inheritdoc />
public partial class _20261226202607_Initial : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "staff",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                login = table.Column<string>(type: "text", nullable: false),
                password_hash = table.Column<string>(type: "text", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("pk_staff", x => x.id);
            });

        migrationBuilder.CreateTable(
            name: "tariffs",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                rates = table.Column<string>(type: "jsonb", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("pk_tariffs", x => x.id);
            });

        migrationBuilder.CreateTable(
            name: "requests",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                code = table.Column<string>(type: "character varying(9)", maxLength: 9, nullable: false),
                name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                phone = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                comment = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                date = table.Column<DateOnly>(type: "date", nullable: false),
                move = table.Column<string>(type: "jsonb", nullable: false),
                price = table.Column<string>(type: "jsonb", nullable: false),
                tariff_id = table.Column<int>(type: "integer", nullable: false),
                status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                history = table.Column<string>(type: "jsonb", nullable: false),
                note = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                xmin = table.Column<uint>(type: "xid", rowVersion: true, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("pk_requests", x => x.id);
                table.ForeignKey(
                    name: "fk_requests_tariffs_tariff_id",
                    column: x => x.tariff_id,
                    principalTable: "tariffs",
                    principalColumn: "id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "ix_requests_code",
            table: "requests",
            column: "code",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "ix_requests_tariff_id",
            table: "requests",
            column: "tariff_id");

        migrationBuilder.CreateIndex(
            name: "ix_staff_login",
            table: "staff",
            column: "login",
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "requests");

        migrationBuilder.DropTable(
            name: "staff");

        migrationBuilder.DropTable(
            name: "tariffs");
    }
}
