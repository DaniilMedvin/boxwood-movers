using System.ComponentModel.DataAnnotations;
using Boxwood.Api.Pricing;

namespace Boxwood.Api.Requests;

public record CreateMoveRequest(
    [Required] MoveInput? Move,
    // Цена, которую клиент видел на экране
    int ExpectedTotal,
    [Required, StringLength(80)] string Name,
    [Required, RegularExpression(@"\+?[\d\s()\-]{9,20}")] string Phone,
    [Required] DateOnly? Date,
    [StringLength(1000)] string? Comment,
    [Range(typeof(bool), "true", "true")] bool Consent);

public record RequestCreated(string Code, int Total);

public record MoveStatusRequest([Required] RequestStatus? Status);

public record SaveNoteRequest([StringLength(1000)] string? Note);

// Без имени и телефона: номер могут подсмотреть
public record PublicRequest(
    string Code, RequestStatus Status, IReadOnlyList<StatusChange> History, DateOnly Date, Move Move, Price Price);

public record RequestResponse(
    int Id, string Code, string Name, string Phone, string Comment, DateOnly Date, Move Move, Price Price, int TariffId,
    RequestStatus Status, IReadOnlyList<StatusChange> History, string Note, DateTimeOffset CreatedAt);
