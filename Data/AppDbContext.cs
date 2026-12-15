using Microsoft.EntityFrameworkCore;

namespace OperatingProfit.Web.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Dataset> Datasets => Set<Dataset>();
    public DbSet<DatasetMonth> DatasetMonths => Set<DatasetMonth>();
    public DbSet<CostRow> CostRows => Set<CostRow>();
    public DbSet<DatasetIssue> DatasetIssues => Set<DatasetIssue>();
    public DbSet<SimulationRun> SimulationRuns => Set<SimulationRun>();
    public DbSet<AppUser> Users => Set<AppUser>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Dataset>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(200);
            e.Property(x => x.FileName).HasMaxLength(600);
            e.Property(x => x.Source).HasMaxLength(20).HasDefaultValue(Dataset.SourceUpload);
            e.Property(x => x.FileCount).HasDefaultValue(1);
            e.Property(x => x.Lines).HasMaxLength(20).HasDefaultValue("");
            e.Property(x => x.FileHash).HasMaxLength(64);
            e.Property(x => x.UploadedBy).HasMaxLength(100);
            e.Property(x => x.Notes).HasMaxLength(500);
            e.HasMany(x => x.Months).WithOne().HasForeignKey(x => x.DatasetId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.Rows).WithOne().HasForeignKey(x => x.DatasetId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.Issues).WithOne().HasForeignKey(x => x.DatasetId).OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<DatasetMonth>(e =>
        {
            e.HasIndex(x => new { x.DatasetId, x.MonthNo }).IsUnique();
            e.PrimitiveCollection(x => x.FixedRates);
        });

        b.Entity<CostRow>(e =>
        {
            e.HasIndex(x => new { x.DatasetId, x.MonthNo });
            e.Property(x => x.ModelCode).HasMaxLength(60);
            e.Property(x => x.UnitType).HasMaxLength(8);
            e.Property(x => x.ProductKey).HasMaxLength(60);
            e.Property(x => x.GroupCode).HasMaxLength(20);
            e.Property(x => x.Series).HasMaxLength(60);
            e.Property(x => x.Category).HasMaxLength(60).HasDefaultValue("");
            e.Property(x => x.ProductLine).HasMaxLength(20).HasDefaultValue("");
            e.Property(x => x.RoyaltyType).HasMaxLength(8).HasDefaultValue("");
            e.Property(x => x.Customer).HasMaxLength(60);
            e.Property(x => x.Region).HasMaxLength(30);
            e.Property(x => x.SourcePart).HasDefaultValue(1);
            e.PrimitiveCollection(x => x.FixedDetail);
            e.Ignore(x => x.DseVariable);
            e.Ignore(x => x.DsePriceRatio);
        });

        b.Entity<DatasetIssue>(e =>
        {
            e.Property(x => x.Severity).HasMaxLength(10);
            e.Property(x => x.Code).HasMaxLength(40);
            e.Property(x => x.Message).HasMaxLength(500);
        });

        b.Entity<SimulationRun>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(120);
            e.Property(x => x.Notes).HasMaxLength(500);
            e.Property(x => x.CreatedBy).HasMaxLength(100);
            e.HasOne(x => x.Dataset).WithMany().HasForeignKey(x => x.DatasetId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.CreatedAt);
        });

        b.Entity<AppUser>(e =>
        {
            e.Property(x => x.UserName).HasMaxLength(60);
            e.Property(x => x.DisplayName).HasMaxLength(100);
            e.Property(x => x.Role).HasMaxLength(20);
            e.Property(x => x.PasswordHash).HasMaxLength(200);
            e.Property(x => x.SecurityStamp).HasMaxLength(40);
            e.Property(x => x.CreatedBy).HasMaxLength(100);
            e.HasIndex(x => x.UserName).IsUnique();
        });
    }
}
