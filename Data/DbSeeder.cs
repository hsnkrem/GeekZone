using System.Text.RegularExpressions;
using GeekZone.Models;
using Microsoft.EntityFrameworkCore;

namespace GeekZone.Data;

public static class DbSeeder
{
    private static readonly Regex YearToken = new(@"^\d{4}$", RegexOptions.Compiled);

    public static async Task SeedMoviesAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<AppDbContext>>();

        // Only seed when the catalog is empty, so restarts don't duplicate rows.
        if (await db.Movies.AnyAsync())
        {
            logger.LogInformation("Movie catalog already seeded ({MovieCount} movies, {GenreCount} genres).",
                await db.Movies.CountAsync(), await db.Genres.CountAsync());
            return;
        }

        var path = Path.Combine(AppContext.BaseDirectory, "Data", "MovieSeedData.txt");
        var lines = await File.ReadAllLinesAsync(path);

        // Genres are shared across movies; keep one instance per name so EF inserts
        // each Genre row once and links the rest through the join table.
        var genreCache = new Dictionary<string, Genre>(StringComparer.OrdinalIgnoreCase);

        foreach (var raw in lines)
        {
            var line = raw.Trim();
            if (line.Length == 0)
                continue;

            var parts = line.Split(',').Select(p => p.Trim()).ToList();

            // The 4-digit year is the anchor: everything before the token just
            // before it is the Title (which may itself contain commas), the token
            // right before the year is the Director, everything after is Genres.
            var yearIndex = parts.FindIndex(p => YearToken.IsMatch(p));
            if (yearIndex < 2)
                throw new InvalidOperationException($"Cannot parse seed line: {line}");

            var title = string.Join(", ", parts.Take(yearIndex - 1));
            var director = parts[yearIndex - 1];
            var year = int.Parse(parts[yearIndex]);
            var genreNames = parts.Skip(yearIndex + 1).Where(g => g.Length > 0);

            var movie = new Movie
            {
                Title = title,
                Director = director,
                ReleaseYear = year
            };

            foreach (var name in genreNames)
            {
                if (!genreCache.TryGetValue(name, out var genre))
                {
                    genre = new Genre { Name = name };
                    genreCache[name] = genre;
                }

                movie.Genres.Add(genre);
            }

            db.Movies.Add(movie);
        }

        await db.SaveChangesAsync();

        logger.LogInformation("Seeded movie catalog: {MovieCount} movies, {GenreCount} genres.",
            await db.Movies.CountAsync(), await db.Genres.CountAsync());
    }
}
