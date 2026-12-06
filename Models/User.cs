namespace GeekZone.Models;

public class User
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    // Stores the BCrypt hash, never the plaintext.
    public string Password { get; set; } = string.Empty;

    public UserRole Role { get; set; } = UserRole.Regular;
}
