namespace Boxwood.Api.Pricing;

public record Move(
    MoveKind Kind, int Rooms, int FromFloor, Lift FromLift, int ToFloor, Lift ToLift, int Km, Packing Packing);

public record PriceLine(string Code, int Amount);

public record Price(IReadOnlyList<PriceLine> Lines, int Total);

// Та же формула повторена в web/src/api/price.ts для демо; обе проверяет seed/price-cases.json
public static class PriceCalculator
{
    public static Price Calculate(Move move, Rates rates)
    {
        bool isFlat = move.Kind == MoveKind.Flat;
        List<PriceLine> lines =
        [
            new("work", (isFlat ? rates.FlatBase : rates.OfficeBase) + (isFlat ? rates.FlatRoom : rates.OfficeRoom) * move.Rooms),
            new("from", Carry(move.FromFloor, move.FromLift, move.Rooms, rates)),
            new("to", Carry(move.ToFloor, move.ToLift, move.Rooms, rates)),
            new("distance", Math.Max(0, move.Km - rates.KmIncluded) * rates.PerKm),
            new("packing", move.Rooms * move.Packing switch
            {
                Packing.Materials => rates.Materials,
                Packing.Full => rates.FullPacking,
                _ => 0
            })
        ];
        return new Price(lines, lines.Sum(l => l.Amount));
    }

    // Первый этаж и грузовой лифт бесплатны; в пассажирский вещи идут в несколько рейсов; без лифта платится каждый этаж
    private static int Carry(int floor, Lift lift, int rooms, Rates rates) =>
        floor <= 1 ? 0 : lift switch
        {
            Lift.None => rates.CarryPerFloor * (floor - 1) * rooms,
            Lift.Passenger => rates.PassengerLift * rooms,
            _ => 0
        };
}
