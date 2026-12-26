using System.Text.Json;
using Boxwood.Api.Data;
using Boxwood.Api.Pricing;

namespace Boxwood.Tests;

public class PriceCalculatorTests
{
    private record PriceCase(string Name, Move Move, int[] Lines, int Total);

    private record PriceCases(Rates Rates, PriceCase[] Cases);

    // Те же примеры проверяет web/src/api/price.test.ts: формула сервера и демо не разойдётся
    [Fact]
    public void Matches_shared_cases()
    {
        string json = File.ReadAllText(Path.Combine(ApiFixture.FindRoot(), "seed", "price-cases.json"));
        PriceCases file = JsonSerializer.Deserialize<PriceCases>(json, AppJson.Options)!;

        Assert.NotEmpty(file.Cases);
        Assert.All(file.Cases, c =>
        {
            Price price = PriceCalculator.Calculate(c.Move, file.Rates);
            Assert.Equal(c.Lines, price.Lines.Select(l => l.Amount));
            Assert.Equal(c.Total, price.Total);
        });
    }
}
