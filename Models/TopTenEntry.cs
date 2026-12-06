using System.ComponentModel.DataAnnotations;

namespace GeekZone.Models;

public class TopTenEntry
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User User { get; set; } = null!;

    public int MovieId { get; set; }
    public Movie Movie { get; set; } = null!;

    [Range(1, 10)]
    public int Position { get; set; }
}
