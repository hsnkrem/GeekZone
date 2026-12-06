namespace GeekZone.DTOs;

public class CommentResponseDto
{
    public int Id { get; set; }

    public int MovieId { get; set; }

    public string UserName { get; set; } = string.Empty;

    public string Text { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }
}
