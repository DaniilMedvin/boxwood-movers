using System.Security.Cryptography;

namespace Boxwood.Api.Requests;

public class RuleException(string code) : Exception(code);

public static class RequestRules
{
    // Без похожих знаков: 0 и O, 1 и I
    private const string Alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

    public static string NewCode() =>
        $"{RandomNumberGenerator.GetString(Alphabet, 4)}-{RandomNumberGenerator.GetString(Alphabet, 4)}";

    // Клиент может ввести номер строчными, с пробелом или без дефиса
    public static string NormalizeCode(string code)
    {
        string clean = string.Concat(code.ToUpperInvariant().Where(char.IsAsciiLetterOrDigit));
        return clean.Length == 8 ? $"{clean[..4]}-{clean[4..]}" : clean;
    }

    public static bool CanMove(RequestStatus from, RequestStatus to) => (from, to) switch
    {
        (RequestStatus.New, RequestStatus.Confirmed or RequestStatus.Cancelled) => true,
        (RequestStatus.Confirmed, RequestStatus.OnTheWay or RequestStatus.Cancelled) => true,
        (RequestStatus.OnTheWay, RequestStatus.Done) => true,
        _ => false
    };

    public static void Move(MoveRequest request, RequestStatus to, DateTimeOffset now)
    {
        if (!CanMove(request.Status, to))
        {
            throw new RuleException("wrongStatus");
        }
        request.Status = to;
        request.History = [.. request.History, new StatusChange(to, now)];
    }
}
