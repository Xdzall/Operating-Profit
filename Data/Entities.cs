namespace OperatingProfit.Web.Data;

/// <summary>
/// Satu data dasar: hasil upload MP Maps Source (1 file berisi CU+CS, atau 2 file line CU dan line CS yang digabung),
/// atau hasil simulasi yang dijadikan data dasar. Hanya satu yang aktif.
/// </summary>
public class Dataset
{
    public const string SourceUpload = "Upload";
    public const string SourceSimulation = "Simulasi";

    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string FileName { get; set; } = "";
    public string FileHash { get; set; } = "";
    public string? Notes { get; set; }
    public string UploadedBy { get; set; } = "";
    public DateTime UploadedAt { get; set; }
    public bool IsActive { get; set; }
    public bool HasErrors { get; set; }
    public int ModelCount { get; set; }
    public int RowCount { get; set; }

    /// <summary>Upload atau Simulasi.</summary>
    public string Source { get; set; } = SourceUpload;
    /// <summary>Log simulasi asal bila Source = Simulasi (tanpa FK supaya log boleh dihapus).</summary>
    public int? SourceRunId { get; set; }
    /// <summary>Jumlah file yang digabung saat upload (1 atau 2).</summary>
    public int FileCount { get; set; } = 1;
    /// <summary>Unit yang ada di data: "CU + CS", "CU", "CS", atau "-".</summary>
    public string Lines { get; set; } = "";

    public List<DatasetMonth> Months { get; set; } = [];
    public List<CostRow> Rows { get; set; } = [];
    public List<DatasetIssue> Issues { get; set; } = [];
}

/// <summary>Header per bulan: kurs dasar dan total baris 4 MP Maps (Juta IDR) untuk cek kecocokan.</summary>
public class DatasetMonth
{
    public int Id { get; set; }
    public int DatasetId { get; set; }
    public int MonthNo { get; set; }            // 1 = Apr … 12 = Mar
    public double FxBase { get; set; }          // IDR per USD
    public double ImportRatio { get; set; }
    public double TotalQty { get; set; }
    public double TotalSales { get; set; }
    public double TotalOp { get; set; }
}

/// <summary>Nilai per unit (IDR) satu model di satu bulan, ditambah atribut master model.</summary>
public class CostRow
{
    public long Id { get; set; }
    public int DatasetId { get; set; }
    public int MonthNo { get; set; }
    public int SourceRow { get; set; }
    /// <summary>Urutan file asal saat upload 2 file (1 = file pertama).</summary>
    public int SourcePart { get; set; } = 1;

    // Master model
    public string ModelCode { get; set; } = "";
    public string UnitType { get; set; } = "Lain";   // CU, CS, Lain
    public string ProductKey { get; set; } = "";     // set (CU+CS) atau kode model
    public string? GroupCode { get; set; }
    public string Series { get; set; } = "";
    public string Customer { get; set; } = "";
    public string Region { get; set; } = "";
    public bool IsService { get; set; }

    // Per unit (IDR)
    public double Qty { get; set; }
    public double Price { get; set; }
    public double MatUsd { get; set; }        // porsi material USD, dinilai dalam IDR pada kurs dasar
    public double ImportRatio { get; set; }   // import charge ÷ harga
    public double Material { get; set; }
    public double Dse { get; set; }
    public double Labor { get; set; }
    public double FixedOther { get; set; }
    public double OpUnit { get; set; }
    /// <summary>
    /// Total fixed non-labor bulan ini (IDR) = qty dasar × FixedOther. Tetap saat qty disimulasikan, jadi tetap
    /// terbawa walau qty hasil simulasi 0 (mis. saat simulasi dijadikan data dasar).
    /// </summary>
    public double FixedTotal { get; set; }
}

public class DatasetIssue
{
    public int Id { get; set; }
    public int DatasetId { get; set; }
    public string Severity { get; set; } = "Info"; // Error, Warning, Info
    public string Code { get; set; } = "";
    public string Message { get; set; } = "";
    public int? MonthNo { get; set; }
}

/// <summary>Log hasil "Generate perbandingan": parameter + hasil lengkap disimpan sebagai JSON.</summary>
public class SimulationRun
{
    public int Id { get; set; }
    public int DatasetId { get; set; }
    public Dataset? Dataset { get; set; }
    public int Number { get; set; }
    public string Name { get; set; } = "";
    public string? Notes { get; set; }
    public string CreatedBy { get; set; } = "";
    public int? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; }

    public int MonthStart { get; set; }
    public int MonthEnd { get; set; }
    public double? FxGlobal { get; set; }
    public int ChangedProducts { get; set; }
    public double SalesBase { get; set; }
    public double SalesSim { get; set; }
    public double OpBase { get; set; }
    public double OpSim { get; set; }

    public string ParametersJson { get; set; } = "{}";
    public string ResultJson { get; set; } = "{}";
}

/// <summary>Akun login. Admin membuat akun Finance (dan admin lain); keduanya bisa memakai semua fitur simulasi.</summary>
public class AppUser
{
    public const string RoleAdmin = "Admin";
    public const string RoleFinance = "Finance";

    public int Id { get; set; }
    public string UserName { get; set; } = "";
    public string DisplayName { get; set; } = "";
    public string Role { get; set; } = RoleFinance;
    public string PasswordHash { get; set; } = "";
    /// <summary>Berubah saat password, peran, atau status diganti: sesi lama otomatis keluar.</summary>
    public string SecurityStamp { get; set; } = Guid.NewGuid().ToString("N");
    public bool IsActive { get; set; } = true;
    /// <summary>Password sementara dari admin: wajib diganti saat login pertama.</summary>
    public bool MustChangePassword { get; set; }
    public int FailedLogins { get; set; }
    public DateTime? LockoutEnd { get; set; }
    public DateTime CreatedAt { get; set; }
    public string CreatedBy { get; set; } = "";
    public DateTime? LastLoginAt { get; set; }
}
