using Boxwood.Api.Data;
using Boxwood.Api.Pricing;
using Microsoft.EntityFrameworkCore;

namespace Boxwood.Api.Requests;

public static class RequestEndpoints
{
    public const string RateLimit = "request";
    public const string TrackRateLimit = "track";

    public static void MapRequestEndpoints(this IEndpointRouteBuilder api)
    {
        api.MapPost("/requests", CreateAsync).AllowAnonymous().RequireRateLimiting(RateLimit);
        api.MapGet("/requests/{code}", TrackAsync).AllowAnonymous().RequireRateLimiting(TrackRateLimit);
    }

    public static void MapAdminRequestEndpoints(this IEndpointRouteBuilder admin)
    {
        // shortcut: все заявки одним списком, добавить страницы, когда их станет больше тысячи
        admin.MapGet("/requests", async (AppDbContext db, CancellationToken ct) =>
            (await db.Requests.AsNoTracking().OrderByDescending(r => r.Id).ToListAsync(ct)).Select(ToResponse));
        admin.MapPut("/requests/{id:int}/status", MoveAsync);
        admin.MapPut("/requests/{id:int}/note", SaveNoteAsync);
    }

    private static async Task<IResult> CreateAsync(
        CreateMoveRequest input, AppDbContext db, TimeProvider time, CancellationToken ct)
    {
        DateTimeOffset now = time.GetUtcNow();
        DateOnly today = DateOnly.FromDateTime(now.UtcDateTime);
        if (input.Date <= today || input.Date > today.AddYears(1))
        {
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["date"] = ["date"] });
        }

        Move move = input.Move!.ToMove();
        Tariff tariff = await db.CurrentTariffAsync(ct);
        Price price = PriceCalculator.Calculate(move, tariff.Rates);

        // Тариф сменился, пока клиент заполнял форму: молча другую цену не записываем
        if (price.Total != input.ExpectedTotal)
        {
            return Results.Problem("priceChanged", statusCode: StatusCodes.Status409Conflict);
        }

        var request = new MoveRequest
        {
            Code = RequestRules.NewCode(),
            Name = input.Name.Trim(),
            Phone = input.Phone.Trim(),
            Comment = input.Comment?.Trim() ?? "",
            Date = input.Date!.Value,
            Move = move,
            Price = price,
            TariffId = tariff.Id,
            History = [new StatusChange(RequestStatus.New, now)],
            CreatedAt = now
        };
        db.Requests.Add(request);
        await db.SaveChangesAsync(ct);
        return Results.Json(new RequestCreated(request.Code, price.Total), statusCode: StatusCodes.Status201Created);
    }

    private static async Task<IResult> TrackAsync(string code, AppDbContext db, CancellationToken ct)
    {
        string normalized = RequestRules.NormalizeCode(code);
        MoveRequest? r = await db.Requests.AsNoTracking().FirstOrDefaultAsync(x => x.Code == normalized, ct);
        return r is null
            ? Results.NotFound()
            : Results.Ok(new PublicRequest(r.Code, r.Status, r.History, r.Date, r.Move, r.Price));
    }

    private static async Task<IResult> MoveAsync(
        int id, MoveStatusRequest body, AppDbContext db, TimeProvider time, CancellationToken ct)
    {
        MoveRequest? request = await db.Requests.FindAsync([id], ct);
        if (request is null)
        {
            return Results.NotFound();
        }

        RequestRules.Move(request, body.Status!.Value, time.GetUtcNow());
        await db.SaveChangesAsync(ct);
        return Results.NoContent();
    }

    private static async Task<IResult> SaveNoteAsync(int id, SaveNoteRequest body, AppDbContext db, CancellationToken ct)
    {
        MoveRequest? request = await db.Requests.FindAsync([id], ct);
        if (request is null)
        {
            return Results.NotFound();
        }

        request.Note = body.Note?.Trim() ?? "";
        await db.SaveChangesAsync(ct);
        return Results.NoContent();
    }

    private static RequestResponse ToResponse(MoveRequest r) => new(
        r.Id, r.Code, r.Name, r.Phone, r.Comment, r.Date, r.Move, r.Price, r.TariffId, r.Status, r.History, r.Note, r.CreatedAt);
}
