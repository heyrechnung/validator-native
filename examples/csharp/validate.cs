using System.Diagnostics;
using System.Text;
using System.Text.Json;

static JsonElement ValidateInvoice(string path)
{
    var binary = OperatingSystem.IsWindows() ? "../hey-validate.exe" : "../hey-validate";
    var start = new ProcessStartInfo(Path.GetFullPath(binary), ["--json", "--lang", "en", path])
    {
        RedirectStandardOutput = true,
        StandardOutputEncoding = Encoding.UTF8,
    };

    using var process = Process.Start(start)!;
    var json = process.StandardOutput.ReadToEnd();
    process.WaitForExit();

    if (process.ExitCode is not (0 or 1))
    {
        throw new InvalidOperationException($"Cannot validate {path}");
    }

    using var document = JsonDocument.Parse(json);
    return document.RootElement.Clone();
}

var path = args.Length > 0 ? args[0] : "../invoices/xrechnung-wrong-total.xml";
var report = ValidateInvoice(path);
var outcome = report.GetProperty("outcome").GetString();

Console.WriteLine($"{path}: {outcome}");
foreach (var issue in report.GetProperty("issues").EnumerateArray())
{
    var source = issue.TryGetProperty("rule", out var rule) ? rule : issue.GetProperty("validator");
    Console.WriteLine($"{source}: {issue.GetProperty("message")}");
}
foreach (var check in report.GetProperty("notChecked").EnumerateArray())
{
    Console.WriteLine($"Not checked: {check.GetProperty("label")}, {check.GetProperty("reason")}");
}

return outcome == "ok" ? 0 : 1;
