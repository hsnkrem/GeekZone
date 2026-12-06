using System.ComponentModel.DataAnnotations;

namespace GeekZone.DTOs;

public class CreateCommentDto
{
    [Required]
    [StringLength(2000, MinimumLength = 1)]
    public string Text { get; set; } = string.Empty;
}
