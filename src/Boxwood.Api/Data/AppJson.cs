using System.Text.Json;
using System.Text.Json.Serialization;

namespace Boxwood.Api.Data;

public static class AppJson
{
    // camelCase и перечисления строками: одинаково в API, в jsonb и в seed
    public static readonly JsonSerializerOptions Options = Configure(new JsonSerializerOptions(JsonSerializerDefaults.Web));

    public static JsonSerializerOptions Configure(JsonSerializerOptions options)
    {
        options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false));
        return options;
    }
}
