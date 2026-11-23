using System.Collections.Concurrent;
using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Html;

namespace OperatingProfit.Web.Services;

/// <summary>
/// Lucide icons (https://lucide.dev, lucide-static 0.460.0, ISC licence) rendered as inline SVG.
/// The icon library ships with the app as an embedded resource (Assets/lucide/icon-nodes.json), so no CDN is needed on the
/// intranet and every Lucide icon name can be used directly: <c>@Icons.Get("file-spreadsheet", 16)</c>.
/// </summary>
public static class Icons
{
    public const string LucideVersion = "0.460.0";
    private const string ResourceName = "lucide.icon-nodes.json";
    private const string Fallback = "circle-help";

    private static readonly Lazy<IReadOnlyDictionary<string, string>> Bodies = new(Load);
    private static readonly ConcurrentDictionary<(string Name, int Size, string? Cls), IHtmlContent> Cache = new();

    /// <summary>True when <paramref name="name"/> is a Lucide icon name.</summary>
    public static bool Exists(string name) => Bodies.Value.ContainsKey(name);

    public static IHtmlContent Get(string name, int size = 18, string? cls = null) =>
        Cache.GetOrAdd((name, size, cls), key => new HtmlString(Render(key.Name, key.Size, key.Cls)));

    private static string Render(string name, int size, string? cls)
    {
        var found = Bodies.Value.TryGetValue(name, out var body);
        if (!found) body = Bodies.Value[Fallback];
        var missing = found ? "" : $" data-missing-icon='{WebUtility.HtmlEncode(name)}'";
        return $"<svg class='icon lucide lucide-{(found ? name : Fallback)}{(string.IsNullOrEmpty(cls) ? "" : " " + cls)}' width='{size}' height='{size}' " +
               $"viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'{missing}>{body}</svg>";
    }

    /// <summary>Turns Lucide's icon nodes (<c>[["path", {"d": "…"}], …]</c>) into the inner SVG markup of every icon.</summary>
    private static IReadOnlyDictionary<string, string> Load()
    {
        using var stream = typeof(Icons).Assembly.GetManifestResourceStream(ResourceName)
            ?? throw new InvalidOperationException($"Embedded resource {ResourceName} (Lucide icons) is missing.");
        using var doc = JsonDocument.Parse(stream);
        var map = new Dictionary<string, string>(StringComparer.Ordinal);
        var sb = new StringBuilder();
        foreach (var icon in doc.RootElement.EnumerateObject())
        {
            sb.Clear();
            foreach (var node in icon.Value.EnumerateArray())
            {
                sb.Append('<').Append(node[0].GetString());
                foreach (var attr in node[1].EnumerateObject())
                {
                    if (attr.Name == "key") continue;
                    sb.Append(' ').Append(attr.Name).Append("='").Append(WebUtility.HtmlEncode(attr.Value.ToString())).Append('\'');
                }
                sb.Append("/>");
            }
            map[icon.Name] = sb.ToString();
        }
        return map;
    }
}
