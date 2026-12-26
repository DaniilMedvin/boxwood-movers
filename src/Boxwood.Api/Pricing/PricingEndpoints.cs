using Boxwood.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Boxwood.Api.Pricing;

public static class PricingEndpoints
{
    public const string RateLimit = "quote";

    public static void MapPricingEndpoints(this IEndpointRouteBuilder api)
    {
        api.MapGet("/tariff", async (AppDbContext db, CancellationToken ct) => ToResponse(await db.CurrentTariffAsync(ct)))
            .AllowAnonymous();
        api.MapPost("/quote", async (MoveInput move, AppDbContext db, CancellationToken ct) =>
                PriceCalculator.Calculate(move.ToMove(), (await db.CurrentTariffAsync(ct)).Rates))
            .AllowAnonymous().RequireRateLimiting(RateLimit);
    }

    public static void MapAdminPricingEndpoints(this IEndpointRouteBuilder admin)
    {
        // shortcut: вся история одним списком, добавить страницы, когда версий станут сотни
        admin.MapGet("/tariffs", async (AppDbContext db, CancellationToken ct) =>
            (await db.Tariffs.AsNoTracking().OrderByDescending(t => t.Id).ToListAsync(ct)).Select(ToResponse));
        admin.MapPost("/tariffs", CreateAsync);
    }

    private static async Task<IResult> CreateAsync(
        RatesInput input, AppDbContext db, TimeProvider time, CancellationToken ct)
    {
        var tariff = new Tariff { Rates = input.ToRates(), CreatedAt = time.GetUtcNow() };
        db.Tariffs.Add(tariff);
        await db.SaveChangesAsync(ct);
        return Results.Json(ToResponse(tariff), statusCode: StatusCodes.Status201Created);
    }

    public static Task<Tariff> CurrentTariffAsync(this AppDbContext db, CancellationToken ct) =>
        db.Tariffs.AsNoTracking().OrderByDescending(t => t.Id).FirstAsync(ct);

    private static TariffResponse ToResponse(Tariff t) => new(t.Id, t.Rates, t.CreatedAt);
}
