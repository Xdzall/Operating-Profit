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
}

public sealed class PageHeader
{
    public string Title { get; set; } = "";
    public string Subtitle { get; set; } = "";
}
