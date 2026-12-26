using Boxwood.Api.Pricing;

namespace Boxwood.Api.Requests;

public enum RequestStatus { New, Confirmed, OnTheWay, Done, Cancelled }

public class MoveRequest
{
    public int Id { get; set; }

    // По нему клиент смотрит статус, поэтому номер случайный, а не по порядку
    public required string Code { get; set; }

    public required string Name { get; set; }
    public required string Phone { get; set; }
    public string Comment { get; set; } = "";
    public DateOnly Date { get; set; }

    // Снимок расчёта: новый тариф эту цену не меняет
    public required Move Move { get; set; }
    public required Price Price { get; set; }
    public int TariffId { get; set; }

    public RequestStatus Status { get; set; }
    public List<StatusChange> History { get; set; } = [];
    public string Note { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
    public uint Version { get; set; }
}

public record StatusChange(RequestStatus Status, DateTimeOffset At);
