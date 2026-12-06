namespace GeekZone.Models;

public class Genre
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    // Many-to-many: one genre applies to many movies.
    public List<Movie> Movies { get; set; } = new();
}
