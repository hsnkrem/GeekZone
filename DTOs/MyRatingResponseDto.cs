namespace GeekZone.DTOs;

public class MyRatingResponseDto
{
    public int MovieId { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Director { get; set; } = string.Empty;

    public int ReleaseYear { get; set; }

    public int Score { get; set; }
}
