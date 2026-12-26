using System.ComponentModel.DataAnnotations;

namespace Boxwood.Api.Pricing;

// Границы — как в калькуляторе на сайте (web/src/utils/move.ts)
public record MoveInput(
    [Required] MoveKind? Kind,
    [Range(1, 5)] int Rooms,
    [Range(1, 30)] int FromFloor,
    [Required] Lift? FromLift,
    [Range(1, 30)] int ToFloor,
    [Required] Lift? ToLift,
    [Range(1, 1000)] int Km,
    [Required] Packing? Packing)
{
    public Move ToMove() => new(
        Kind!.Value, Rooms, FromFloor, FromLift!.Value, ToFloor, ToLift!.Value, Km, Packing!.Value);
}

public record RatesInput(
    [Range(0, 1_000_000)] int FlatBase,
    [Range(0, 1_000_000)] int FlatRoom,
    [Range(0, 1_000_000)] int OfficeBase,
    [Range(0, 1_000_000)] int OfficeRoom,
    [Range(0, 1_000_000)] int CarryPerFloor,
    [Range(0, 1_000_000)] int PassengerLift,
    [Range(0, 1000)] int KmIncluded,
    [Range(0, 1_000_000)] int PerKm,
    [Range(0, 1_000_000)] int Materials,
    [Range(0, 1_000_000)] int FullPacking)
{
    public Rates ToRates() => new(
        FlatBase, FlatRoom, OfficeBase, OfficeRoom, CarryPerFloor, PassengerLift, KmIncluded, PerKm, Materials, FullPacking);
}

public record TariffResponse(int Id, Rates Rates, DateTimeOffset CreatedAt);
