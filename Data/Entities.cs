namespace OperatingProfit.Web.Data;

/// <summary>
/// Satu data dasar: hasil upload file data dasar (1 file berisi CU+CS, atau 2 file line CU dan line CS yang digabung),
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

/// <summary>Header per bulan: kurs, rasio, rate fixed cost, dan total bulan (Juta IDR) dari baris model yang dipakai.</summary>
public class DatasetMonth
{
    public int Id { get; set; }
    public int DatasetId { get; set; }
    public int MonthNo { get; set; }            // 1 = Apr … 12 = Mar
    public double FxBase { get; set; }          // IDR per USD (sel J3)
    public double FxYen { get; set; }           // IDR per YEN (sel J4)
    public double ImportRatio { get; set; }     // rasio import charge (sel N5)
    /// <summary>Rate fixed cost per SUT (baris 3), urutan sesuai <c>BaseFormat.FixedDetail</c>.</summary>
    public double[] FixedRates { get; set; } = [];
    public double TotalQty { get; set; }
    public double TotalSales { get; set; }
    public double TotalOp { get; set; }
}

/// <summary>
/// Nilai per unit (IDR) satu model di satu bulan, ditambah atribut dari sheet Master Model.
/// Nilai USD (harga ekspor, material import) disimpan dalam IDR pada kurs dasar bulan itu.
/// </summary>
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
    /// <summary>Kode grup format MP Maps lama; kosong untuk format data dasar baru.</summary>
    public string? GroupCode { get; set; }
    public string Series { get; set; } = "";         // Series 2 (PN, QN, N, …)
    public string Category { get; set; } = "";       // Series 1 (Inverter, Non-Inverter, 4-WAY CASSETTE, …)
    public string ProductLine { get; set; } = "";    // Series 3 (RAC, CAC)
    public string RoyaltyType { get; set; } = "";    // A = % harga, B = 0, C = nilai tetap per unit
    public string Customer { get; set; } = "";
    public string Region { get; set; } = "";         // Domestik / Ekspor (Destination)
    /// <summary>Baris sales service format MP Maps lama.</summary>
    public bool IsService { get; set; }

    // Per unit (IDR)
    public double Qty { get; set; }
    public double Price { get; set; }         // harga total (J)
    public double PriceUsd { get; set; }      // porsi harga dalam USD (ekspor), dinilai dalam IDR pada kurs dasar

    public double MatUsd { get; set; }        // material USD (import), dinilai dalam IDR pada kurs dasar
    public double MatLocal { get; set; }      // material IDR (local)
    public double ImportCharge { get; set; }
    public double DomTrans { get; set; }
    public double Spoilage { get; set; }
    public double MatOthers { get; set; }     // others (PL) dan kolom material lain
    public double ImportRatio { get; set; }   // import charge ÷ harga
    public double Material { get; set; }      // total material (S)

    public double SalesPromo { get; set; }
    public double Royalty { get; set; }
    public double Logistic { get; set; }
    public double ExportCharge { get; set; }
    public double Warranty { get; set; }      // fixed
    public double DseOthers { get; set; }     // fixed
    public double Dse { get; set; }           // total DSE (Z)

    /// <summary>Direct labor (variable, ikut qty).</summary>
    public double Labor { get; set; }
    public double IndirectLabor { get; set; }
    public double Moh { get; set; }           // manufacturing exp + production group exp
    public double Depreciation { get; set; }
    public double Moulding { get; set; }
    public double HeadOffice { get; set; }
    public double IncDecFixed { get; set; }
    /// <summary>Rincian fixed cost per unit (rate × SUT), urutan sesuai <c>BaseFormat.FixedDetail</c>.</summary>
    public double[] FixedDetail { get; set; } = [];
    public double Sut { get; set; }

    /// <summary>Fixed cost per unit selain direct labor, termasuk inc/dec fixed cost.</summary>
    public double FixedOther { get; set; }
    public double OpUnit { get; set; }
    /// <summary>
    /// Fixed non-labor yang ditanggung baris bulan ini (IDR) = qty dasar × FixedOther. Saat qty disimulasikan, total
    /// bulan tetap dan dibagi ulang ke model menurut qty × rate × SUT (<c>SimulationEngine.ShareFixed</c>).
    /// </summary>
    public double FixedTotal { get; set; }
    /// <summary>DSE fixed yang ditanggung baris bulan ini (IDR) = qty dasar × (warranty + others); dibagi ulang seperti FixedTotal.</summary>
    public double DseFixedTotal { get; set; }

    /// <summary>DSE per unit yang ikut qty (tanpa warranty dan others).</summary>
    public double DseVariable => Dse - Warranty - DseOthers;

    /// <summary>Bagian DSE yang mengikuti harga: sales promotion, export charge, dan royalty kecuali tipe C (nilai tetap).</summary>
    public double DsePriceRatio => Price != 0
        ? (SalesPromo + ExportCharge + (string.Equals(RoyaltyType, "C", StringComparison.OrdinalIgnoreCase) ? 0 : Royalty)) / Price
        : 0;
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
