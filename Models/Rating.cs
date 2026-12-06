using System.ComponentModel.DataAnnotations;

namespace GeekZone.Models;

public class Rating
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User User { get; set; } = null!;

    public int MovieId { get; set; }
    public Movie Movie { get; set; } = null!;

    [Range(1, 10)]
    public int Score { get; set; }
}
