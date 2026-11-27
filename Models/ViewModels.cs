using OperatingProfit.Web.Data;
using OperatingProfit.Web.Services;

namespace OperatingProfit.Web.Models;

public sealed class EditorViewModel
{
    public ActiveData? Data { get; set; }
    public SimulationRun? FromRun { get; set; }
    public SimulationInput? Initial { get; set; }
}

public sealed class CompareViewModel
{
    public List<SimulationRun> Logs { get; set; } = [];
    public SimulationRun? Run { get; set; }
    public SimulationInput? Parameters { get; set; }
    public SimulationResult? Result { get; set; }
    public List<(SimulationRun Run, SimulationResult Result)> Compared { get; set; } = [];
    public string Tab { get; set; } = "ringkasan";
}

public sealed class DataViewModel
{
    public List<Dataset> Datasets { get; set; } = [];
    public Dataset? Active { get; set; }
    public Dataset? Focus { get; set; }
    public List<DatasetMonth> ActiveMonths { get; set; } = [];
    public List<SimulationRun> Runs { get; set; } = [];
    /// <summary>Average base exchange rate (IDR / USD) per dataset id.</summary>
    public Dictionary<int, double> AvgFx { get; set; } = [];
}

public sealed class UsersViewModel
{
    public List<AppUser> Users { get; set; } = [];
    public int CurrentUserId { get; set; }
}

public sealed class LoginViewModel
{
    public string? UserName { get; set; }
    public string? Password { get; set; }
    public bool Remember { get; set; }
    public string? ReturnUrl { get; set; }
    public string? Error { get; set; }
}

public sealed class SetupViewModel
{
    public string? UserName { get; set; }
    public string? DisplayName { get; set; }
    public string? Password { get; set; }
    public string? Confirm { get; set; }
    public string? Error { get; set; }
}

public sealed class PasswordViewModel
{
    public string? Current { get; set; }
    public string? Next { get; set; }
    public string? Confirm { get; set; }
    public bool Forced { get; set; }
    public string? Error { get; set; }
}
