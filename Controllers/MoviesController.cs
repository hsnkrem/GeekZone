using GeekZone.Data;
using GeekZone.DTOs;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GeekZone.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MoviesController : ControllerBase
{
    private readonly AppDbContext _db;

    public MoviesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<MovieResponseDto>>> GetAll()
    {
        var movies = await _db.Movies
            .OrderBy(m => m.Title)
            .Select(m => new MovieResponseDto
            {
                Id = m.Id,
                Title = m.Title,
                Director = m.Director,
                ReleaseYear = m.ReleaseYear,
                Genres = m.Genres.Select(g => g.Name).ToList()
            })
            .ToListAsync();

        return Ok(movies);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<MovieResponseDto>> GetById(int id)
    {
        var movie = await _db.Movies
            .Where(m => m.Id == id)
            .Select(m => new MovieResponseDto
            {
                Id = m.Id,
                Title = m.Title,
                Director = m.Director,
                ReleaseYear = m.ReleaseYear,
                Genres = m.Genres.Select(g => g.Name).ToList()
            })
            .SingleOrDefaultAsync();

        if (movie is null)
            return NotFound();

        return Ok(movie);
    }

    [HttpGet("search")]
    public async Task<ActionResult<IEnumerable<MovieResponseDto>>> Search([FromQuery] string title)
    {
        if (string.IsNullOrWhiteSpace(title))
            return BadRequest("Query parameter 'title' is required.");

        var movies = await _db.Movies
            .Where(m => EF.Functions.Like(m.Title, $"%{title}%"))
            .OrderBy(m => m.Title)
            .Select(m => new MovieResponseDto
            {
                Id = m.Id,
                Title = m.Title,
                Director = m.Director,
                ReleaseYear = m.ReleaseYear,
                Genres = m.Genres.Select(g => g.Name).ToList()
            })
            .ToListAsync();

        return Ok(movies);
    }
}
