namespace GeekZone.Models;

public class Movie
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Director { get; set; } = string.Empty;

    public int ReleaseYear { get; set; }

    // Many-to-many: one movie can have several genres.
    public List<Genre> Genres { get; set; } = new();
}
