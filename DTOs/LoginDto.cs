using System.ComponentModel.DataAnnotations;

namespace GeekZone.DTOs;

public class LoginDto
{
    [Required]
    public string Name { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}
