using System.ComponentModel.DataAnnotations;

namespace GeekZone.DTOs;

public class RateMovieDto
{
    [Range(1, 10)]
    public int Score { get; set; }
}
