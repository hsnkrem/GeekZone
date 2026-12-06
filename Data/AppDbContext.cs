using GeekZone.Models;
using Microsoft.EntityFrameworkCore;

namespace GeekZone.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<Movie> Movies => Set<Movie>();
    public DbSet<Genre> Genres => Set<Genre>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Rating> Ratings => Set<Rating>();
    public DbSet<Comment> Comments => Set<Comment>();
    public DbSet<TopTenEntry> TopTenEntries => Set<TopTenEntry>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // One rating per user per movie, enforced at the database level.
        modelBuilder.Entity<Rating>()
            .HasIndex(r => new { r.UserId, r.MovieId })
            .IsUnique();

        // Delete behavior: when a User is removed, their Ratings and Comments
        // go with them. Cascade is also the EF default for these required FKs;
        // we state it explicitly so the intent is visible in the model.
        modelBuilder.Entity<Rating>()
            .HasOne(r => r.User)
            .WithMany()
            .HasForeignKey(r => r.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Comment>()
            .HasOne(c => c.User)
            .WithMany()
            .HasForeignKey(c => c.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Movie -> Rating / Comment: Restrict, not Cascade. Movies are never deleted
        // via the API, so this never fires in practice. Its purpose is portability:
        // on SQL Server, cascade paths from BOTH User and Movie into the same table
        // fail at migration time ("may cause cycles or multiple cascade paths").
        // SQLite tolerates it, but we set it now so a later provider switch is clean.
        modelBuilder.Entity<Rating>()
            .HasOne(r => r.Movie)
            .WithMany()
            .HasForeignKey(r => r.MovieId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Comment>()
            .HasOne(c => c.Movie)
            .WithMany()
            .HasForeignKey(c => c.MovieId)
            .OnDelete(DeleteBehavior.Restrict);

        // Top 10 list: two independent uniqueness rules, so two separate indexes.
        // (UserId, MovieId) unique -> the same movie can't appear twice in a user's list.
        modelBuilder.Entity<TopTenEntry>()
            .HasIndex(t => new { t.UserId, t.MovieId })
            .IsUnique();

        // (UserId, Position) unique -> two movies can't share a position in a user's list.
        modelBuilder.Entity<TopTenEntry>()
            .HasIndex(t => new { t.UserId, t.Position })
            .IsUnique();

        // Same portability fix as Rating/Comment: Movie side Restrict, User side Cascade (default).
        modelBuilder.Entity<TopTenEntry>()
            .HasOne(t => t.User)
            .WithMany()
            .HasForeignKey(t => t.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<TopTenEntry>()
            .HasOne(t => t.Movie)
            .WithMany()
            .HasForeignKey(t => t.MovieId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
