using System.Threading.RateLimiting;
using Boxwood.Api.Data;
using Boxwood.Api.Pricing;
using Boxwood.Api.Requests;
using Boxwood.Api.Staff;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// EF Core на PostgreSQL, имена таблиц и колонок в snake_case
builder.Services.AddDbContext<AppDbContext>((sp, options) => options
    .UseNpgsql(sp.GetRequiredService<IConfiguration>().GetConnectionString("Postgres")
        ?? throw new InvalidOperationException("Нет строки подключения ConnectionStrings:Postgres"))
    .UseSnakeCaseNamingConvention());

builder.Services.ConfigureHttpJsonOptions(options => AppJson.Configure(options.SerializerOptions));

// Проверка тел запросов по атрибутам, ошибки в формате problem+json
builder.Services.AddValidation();
builder.Services.AddProblemDetails();

// Вход сотрудников по cookie; для API — коды 401 и 403 вместо редиректа
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.Cookie.Name = "boxwood_staff";
        options.Cookie.HttpOnly = true;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.ExpireTimeSpan = TimeSpan.FromHours(12);
        options.Events.OnRedirectToLogin = context =>
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return Task.CompletedTask;
        };
        options.Events.OnRedirectToAccessDenied = context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            return Task.CompletedTask;
        };
    });

// Закрыто по умолчанию: без явного AllowAnonymous эндпоинт требует вход
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
builder.Services.AddSingleton<IPasswordHasher<StaffUser>, PasswordHasher<StaffUser>>();

// Лимиты с одного адреса: перебор пароля и номеров, спам заявками
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy(AuthEndpoints.RateLimit, http => PerAddress(http, 10));
    options.AddPolicy(RequestEndpoints.RateLimit, http => PerAddress(http, 5));
    options.AddPolicy(RequestEndpoints.TrackRateLimit, http => PerAddress(http, 20));
    options.AddPolicy(PricingEndpoints.RateLimit, http => PerAddress(http, 240));
});

// Сотрудник из настроек, первый тариф и демо-заявки при старте
builder.Services.AddScoped<Seeder>();
builder.Services.AddSingleton(TimeProvider.System);

var app = builder.Build();

// Миграции и начальные данные — до приёма запросов
using (IServiceScope scope = app.Services.CreateScope())
{
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<Seeder>().RunAsync(app.Lifetime.ApplicationStopping);
}

// Нарушенное правило или одновременная правка — 409 с кодом; текст на нужном языке подставит сайт
app.UseExceptionHandler(errors => errors.Run(async context =>
{
    Exception? error = context.Features.Get<IExceptionHandlerFeature>()?.Error;
    IResult result = error switch
    {
        RuleException e => Results.Problem(e.Message, statusCode: 409),
        DbUpdateConcurrencyException => Results.Problem("changedByOther", statusCode: 409),
        BadHttpRequestException e => Results.Problem(statusCode: e.StatusCode),
        _ => Results.Problem(statusCode: 500)
    };
    await result.ExecuteAsync(context);
}));

// Собранный фронтенд из wwwroot
app.UseDefaultFiles();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

RouteGroupBuilder api = app.MapGroup("/api");
api.MapPricingEndpoints();
api.MapRequestEndpoints();
api.MapAuthEndpoints();

RouteGroupBuilder admin = api.MapGroup("/admin");
admin.MapAdminPricingEndpoints();
admin.MapAdminRequestEndpoints();

// Неизвестный адрес API — 404, а не страница сайта
api.MapFallback(() => Results.NotFound()).AllowAnonymous();

// Остальные адреса открывает React Router
app.MapFallbackToFile("index.html").AllowAnonymous();

app.Run();

static RateLimitPartition<string> PerAddress(HttpContext http, int perMinute) =>
    RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress?.ToString() ?? "",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = perMinute, Window = TimeSpan.FromMinutes(1) });

public partial class Program;
