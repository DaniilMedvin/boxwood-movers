namespace Boxwood.Api.Pricing;

public enum MoveKind { Flat, Office }

public enum Lift { None, Passenger, Cargo }

public enum Packing { None, Materials, Full }

// Ставки в гривнах
public record Rates(
    int FlatBase,
    int FlatRoom,
    int OfficeBase,
    int OfficeRoom,
    int CarryPerFloor,
    int PassengerLift,
    int KmIncluded,
    int PerKm,
    int Materials,
    int FullPacking);

// Строка не меняется: новые цены — это новая строка, действует последняя
public class Tariff
{
    public int Id { get; set; }
    public required Rates Rates { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
