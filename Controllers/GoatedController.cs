using GeekZone.Data;
using GeekZone.DTOs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GeekZone.Controllers;

[ApiController]
[Route("api/goated")]
public class GoatedController : ControllerBase
{
    private readonly AppDbContext _db;

    public GoatedController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<GoatedMovieDto>>> GetMostPicked()
    {
        var goated = await _db.TopTenEntries
            .GroupBy(t => t.MovieId)
            .Select(g => new { MovieId = g.Key, PickCount = g.Count() })
            .OrderByDescending(x => x.PickCount)
            .ThenBy(x => x.MovieId)
            .Take(10)
            .Join(
                _db.Movies,
                x => x.MovieId,
                m => m.Id,
                (x, m) => new GoatedMovieDto
                {
                    MovieId = m.Id,
                    Title = m.Title,
                    Director = m.Director,
                    ReleaseYear = m.ReleaseYear,
                    PickCount = x.PickCount
                })
            .ToListAsync();

        return Ok(goated);
    }
}
