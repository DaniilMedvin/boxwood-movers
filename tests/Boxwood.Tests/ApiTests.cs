using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Boxwood.Api.Data;
using Boxwood.Api.Pricing;
using Boxwood.Api.Requests;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Boxwood.Tests;

// Лимит — 5 заявок в минуту с адреса, поэтому на все тесты класса их не больше пяти
public class ApiTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly object Flat = new
    {
        kind = "flat", rooms = 2, fromFloor = 5, fromLift = "none", toFloor = 3, toLift = "passenger", km = 20, packing = "materials"
    };

    private static object Body(int total, string phone = "+380 00 000 00 09", int inDays = 7, object? move = null) => new
    {
        move = move ?? Flat,
        expectedTotal = total,
        name = "Тест",
        phone,
        date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(inDays),
        comment = "",
        consent = true
    };

    private static async Task<int> QuoteAsync(HttpClient client)
    {
        HttpResponseMessage response = await client.PostAsJsonAsync("/api/quote", Flat);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<Price>(AppJson.Options))!.Total;
    }

    [Fact]
    public async Task Request_keeps_its_price_when_tariff_changes()
    {
        HttpClient client = api.CreateClient();
        HttpClient staff = await api.SignInAsync();
        int total = await QuoteAsync(client);

        HttpResponseMessage created = await client.PostAsJsonAsync("/api/requests", Body(total));
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        string code = (await created.Content.ReadFromJsonAsync<RequestCreated>())!.Code;

        TariffResponse tariff = (await client.GetFromJsonAsync<TariffResponse>("/api/tariff", AppJson.Options))!;
        HttpResponseMessage changed = await staff.PostAsJsonAsync(
            "/api/admin/tariffs", tariff.Rates with { FlatBase = tariff.Rates.FlatBase + 1000 }, AppJson.Options);
        Assert.Equal(HttpStatusCode.Created, changed.StatusCode);

        // Новый расчёт дороже, старая заявка — по прежней цене
        Assert.Equal(total + 1000, await QuoteAsync(client));
        PublicRequest tracked = (await client.GetFromJsonAsync<PublicRequest>($"/api/requests/{code.ToLowerInvariant()}", AppJson.Options))!;
        Assert.Equal(total, tracked.Price.Total);

        // Клиент, который видел старую цену, получает отказ, а не молча новую
        HttpResponseMessage late = await client.PostAsJsonAsync("/api/requests", Body(total));
        Assert.Equal(HttpStatusCode.Conflict, late.StatusCode);
        Assert.Contains("priceChanged", await late.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Tracking_does_not_show_personal_data()
    {
        HttpClient client = api.CreateClient();
        string body = await client.GetStringAsync("/api/requests/K7MD-42XR");

        Assert.DoesNotContain("Гриценко", JsonDocument.Parse(body).RootElement.ToString());
        Assert.False(JsonDocument.Parse(body).RootElement.TryGetProperty("phone", out _));
        Assert.False(JsonDocument.Parse(body).RootElement.TryGetProperty("name", out _));
        Assert.False(JsonDocument.Parse(body).RootElement.TryGetProperty("note", out _));
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/requests/AAAA-AAAA")).StatusCode);
    }

    [Fact]
    public async Task Bad_fields_are_named()
    {
        HttpClient client = api.CreateClient();

        HttpResponseMessage phone = await client.PostAsJsonAsync("/api/requests", Body(1, phone: "нет"));
        Assert.Equal(HttpStatusCode.BadRequest, phone.StatusCode);
        Assert.Contains("phone", await phone.Content.ReadAsStringAsync(), StringComparison.OrdinalIgnoreCase);

        HttpResponseMessage date = await client.PostAsJsonAsync("/api/requests", Body(1, inDays: 0));
        Assert.Equal(HttpStatusCode.BadRequest, date.StatusCode);
        Assert.Contains("date", await date.Content.ReadAsStringAsync());

        HttpResponseMessage rooms = await client.PostAsJsonAsync("/api/quote", new
        {
            kind = "flat", rooms = 40, fromFloor = 1, fromLift = "none", toFloor = 1, toLift = "none", km = 5, packing = "none"
        });
        Assert.Equal(HttpStatusCode.BadRequest, rooms.StatusCode);
    }

    [Theory]
    [InlineData("GET", "/api/admin/requests")]
    [InlineData("PUT", "/api/admin/requests/1/status")]
    [InlineData("PUT", "/api/admin/requests/1/note")]
    [InlineData("GET", "/api/admin/tariffs")]
    [InlineData("POST", "/api/admin/tariffs")]
    [InlineData("GET", "/api/auth/me")]
    public async Task Admin_needs_login(string method, string url)
    {
        var request = new HttpRequestMessage(new HttpMethod(method), url) { Content = JsonContent.Create(new { }) };
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().SendAsync(request)).StatusCode);
    }

    [Fact]
    public async Task Staff_moves_request_and_client_sees_it()
    {
        HttpClient staff = await api.SignInAsync();
        RequestResponse request = (await staff.GetFromJsonAsync<RequestResponse[]>("/api/admin/requests", AppJson.Options))!
            .Single(r => r.Code == "R4YH-T7JK");

        Assert.Equal(HttpStatusCode.Conflict, (await staff.PutAsJsonAsync($"/api/admin/requests/{request.Id}/status", new { status = "done" })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await staff.PutAsJsonAsync($"/api/admin/requests/{request.Id}/status", new { status = "confirmed" })).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await staff.PutAsJsonAsync($"/api/admin/requests/{request.Id}/note", new { note = " Звонить утром " })).StatusCode);

        PublicRequest tracked = (await api.CreateClient().GetFromJsonAsync<PublicRequest>("/api/requests/R4YH-T7JK", AppJson.Options))!;
        Assert.Equal(RequestStatus.Confirmed, tracked.Status);
        Assert.Equal([RequestStatus.New, RequestStatus.Confirmed], tracked.History.Select(h => h.Status));
        request = (await staff.GetFromJsonAsync<RequestResponse[]>("/api/admin/requests", AppJson.Options))!.Single(r => r.Id == request.Id);
        Assert.Equal("Звонить утром", request.Note);
    }

    [Fact]
    public async Task Two_managers_do_not_overwrite_each_other()
    {
        using IServiceScope one = api.Services.CreateScope(), two = api.Services.CreateScope();
        AppDbContext first = one.ServiceProvider.GetRequiredService<AppDbContext>(), second = two.ServiceProvider.GetRequiredService<AppDbContext>();
        MoveRequest a = await first.Requests.SingleAsync(r => r.Code == "G9LE-5CVM"), b = await second.Requests.SingleAsync(r => r.Code == "G9LE-5CVM");

        RequestRules.Move(a, RequestStatus.Confirmed, DateTimeOffset.UtcNow);
        await first.SaveChangesAsync();
        RequestRules.Move(b, RequestStatus.Cancelled, DateTimeOffset.UtcNow);
        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => second.SaveChangesAsync());
    }

    [Fact]
    public async Task Tariff_with_negative_rate_is_rejected()
    {
        HttpClient staff = await api.SignInAsync();
        TariffResponse tariff = (await staff.GetFromJsonAsync<TariffResponse>("/api/tariff", AppJson.Options))!;
        Assert.Equal(HttpStatusCode.BadRequest,
            (await staff.PostAsJsonAsync("/api/admin/tariffs", tariff.Rates with { PerKm = -1 }, AppJson.Options)).StatusCode);
    }
}
