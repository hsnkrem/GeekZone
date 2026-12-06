namespace GeekZone.DTOs;

public class TopTenEntryResponseDto
{
    public int Position { get; set; }

    public int MovieId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Director { get; set; } = string.Empty;

    public int ReleaseYear { get; set; }
}
