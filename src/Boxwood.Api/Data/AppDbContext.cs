using System.Text.Json;
using Boxwood.Api.Pricing;
using Boxwood.Api.Requests;
using Boxwood.Api.Staff;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Boxwood.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Tariff> Tariffs => Set<Tariff>();
    public DbSet<MoveRequest> Requests => Set<MoveRequest>();
    public DbSet<StaffUser> Staff => Set<StaffUser>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        Json(model.Entity<Tariff>().Property(t => t.Rates));

        model.Entity<MoveRequest>(request =>
        {
            // Длины полей — как в CreateMoveRequest
            request.Property(r => r.Code).HasMaxLength(9);
            request.Property(r => r.Name).HasMaxLength(80);
            request.Property(r => r.Phone).HasMaxLength(20);
            request.Property(r => r.Comment).HasMaxLength(1000);
            request.Property(r => r.Note).HasMaxLength(1000);
            request.Property(r => r.Status).HasConversion<string>().HasMaxLength(20);
            request.HasIndex(r => r.Code).IsUnique();

            // Расчёт и история — снимки, хранятся в jsonb
            Json(request.Property(r => r.Move));
            Json(request.Property(r => r.Price));
            Json(request.Property(r => r.History));

            // Тариф, по которому считали, удалить нельзя
            request.HasOne<Tariff>().WithMany().HasForeignKey(r => r.TariffId).OnDelete(DeleteBehavior.Restrict);

            // Версия строки: заявку не разберут двое сразу
            request.Property(r => r.Version).IsRowVersion();
        });

        // Уникальный логин сотрудника
        model.Entity<StaffUser>().HasIndex(u => u.Login).IsUnique();
    }

    private static void Json<T>(PropertyBuilder<T> property) where T : class
    {
        JsonSerializerOptions json = AppJson.Options;
        property.HasColumnType("jsonb").HasConversion(
            value => JsonSerializer.Serialize(value, json),
            text => JsonSerializer.Deserialize<T>(text, json)!,
            // Значения не меняются на месте, их только заменяют целиком
            new ValueComparer<T>((a, b) => ReferenceEquals(a, b), v => v.GetHashCode(), v => v));
    }
}
