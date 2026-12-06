namespace GeekZone.DTOs;

public class MovieResponseDto
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Director { get; set; } = string.Empty;

    public int ReleaseYear { get; set; }

    public List<string> Genres { get; set; } = new();
}
