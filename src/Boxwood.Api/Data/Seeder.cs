using System.Text.Json;
using Boxwood.Api.Pricing;
using Boxwood.Api.Requests;
using Boxwood.Api.Staff;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Boxwood.Api.Data;

public class Seeder(AppDbContext db, IConfiguration config, IPasswordHasher<StaffUser> hasher, TimeProvider time)
{
    private record SeedTariff(int DaysAgo, Rates Rates);

    private record SeedStep(RequestStatus Status, int HoursAgo);

    private record SeedRequest(
        string Code, string Name, string Phone, string Comment, int InDays, int Tariff, Move Move,
        SeedStep[] History, string Note);

    public async Task RunAsync(CancellationToken ct)
    {
        await SyncStaffAsync(ct);

        // Без тарифа сайт не посчитает цену, поэтому он нужен и без демо-заявок
        string path = config["Seed:Path"] ?? throw new InvalidOperationException("Задайте Seed:Path с начальным тарифом");
        if (!await db.Tariffs.AnyAsync(ct))
        {
            await AddStartDataAsync(path, config.GetValue("Seed:Requests", true), ct);
        }
    }

    // Пароль меняется там же, где задаётся: новое значение в настройках и перезапуск
    private async Task SyncStaffAsync(CancellationToken ct)
    {
        string? login = config["Staff:Login"];
        string? password = config["Staff:Password"];
        if (string.IsNullOrWhiteSpace(login) || string.IsNullOrWhiteSpace(password))
        {
            throw new InvalidOperationException("Задайте Staff:Login и Staff:Password для входа в админку");
        }

        StaffUser? user = await db.Staff.FirstOrDefaultAsync(u => u.Login == login, ct);
        if (user is null)
        {
            user = new StaffUser { Login = login };
            db.Staff.Add(user);
        }
        if (user.PasswordHash == "" ||
            hasher.VerifyHashedPassword(user, user.PasswordHash, password) == PasswordVerificationResult.Failed)
        {
            user.PasswordHash = hasher.HashPassword(user, password);
        }
        await db.SaveChangesAsync(ct);
    }

    private async Task AddStartDataAsync(string path, bool withRequests, CancellationToken ct)
    {
        DateTimeOffset now = time.GetUtcNow();
        SeedTariff[] seedTariffs = await ReadAsync<SeedTariff>(Path.Combine(path, "tariffs.json"), ct);
        List<Tariff> tariffs = [];
        foreach (SeedTariff seed in seedTariffs)
        {
            var tariff = new Tariff { Rates = seed.Rates, CreatedAt = now.AddDays(-seed.DaysAgo) };
            tariffs.Add(tariff);
            db.Tariffs.Add(tariff);
            // По одному: действует тариф с наибольшим номером, порядок важен
            await db.SaveChangesAsync(ct);
        }

        if (!withRequests)
        {
            return;
        }
        foreach (SeedRequest seed in await ReadAsync<SeedRequest>(Path.Combine(path, "requests.json"), ct))
        {
            List<StatusChange> history = [.. seed.History.Select(h => new StatusChange(h.Status, now.AddHours(-h.HoursAgo)))];
            Tariff tariff = tariffs[seed.Tariff];
            db.Requests.Add(new MoveRequest
            {
                Code = seed.Code,
                Name = seed.Name,
                Phone = seed.Phone,
                Comment = seed.Comment,
                Date = DateOnly.FromDateTime(now.UtcDateTime).AddDays(seed.InDays),
                Move = seed.Move,
                Price = PriceCalculator.Calculate(seed.Move, tariff.Rates),
                TariffId = tariff.Id,
                Status = history[^1].Status,
                History = history,
                Note = seed.Note,
                CreatedAt = history[0].At
            });
            await db.SaveChangesAsync(ct);
        }
    }

    private static async Task<T[]> ReadAsync<T>(string file, CancellationToken ct)
    {
        await using FileStream stream = File.OpenRead(file);
        return await JsonSerializer.DeserializeAsync<T[]>(stream, AppJson.Options, ct)
            ?? throw new InvalidOperationException($"Пустой файл {file}");
    }
}
