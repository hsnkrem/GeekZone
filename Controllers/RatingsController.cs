using System.Security.Claims;
using GeekZone.Data;
using GeekZone.DTOs;
using GeekZone.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GeekZone.Controllers;

[ApiController]
[Authorize]
[Route("api/movies/{movieId:int}/rating")]
public class RatingsController : ControllerBase
{
    private readonly AppDbContext _db;

    public RatingsController(AppDbContext db)
    {
        _db = db;
    }

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPut]
    public async Task<ActionResult<RatingResponseDto>> Upsert(int movieId, RateMovieDto dto)
    {
        var movieExists = await _db.Movies.AnyAsync(m => m.Id == movieId);
        if (!movieExists)
            return NotFound($"Movie {movieId} does not exist.");

        var userId = CurrentUserId;

        var rating = await _db.Ratings
            .SingleOrDefaultAsync(r => r.UserId == userId && r.MovieId == movieId);

        if (rating is null)
        {
            rating = new Rating { UserId = userId, MovieId = movieId, Score = dto.Score };
            _db.Ratings.Add(rating);
        }
        else
        {
            rating.Score = dto.Score;
        }

        await _db.SaveChangesAsync();

        return Ok(new RatingResponseDto { MovieId = movieId, Score = rating.Score });
    }

    [HttpGet]
    public async Task<ActionResult<RatingResponseDto>> Get(int movieId)
    {
        var userId = CurrentUserId;

        var rating = await _db.Ratings
            .SingleOrDefaultAsync(r => r.UserId == userId && r.MovieId == movieId);

        if (rating is null)
            return NotFound();

        return Ok(new RatingResponseDto { MovieId = movieId, Score = rating.Score });
    }

    // Absolute route: not scoped to a single movie. Lists every movie the
    // current user has rated, for the profile page.
    [HttpGet("/api/me/ratings")]
    public async Task<ActionResult<IEnumerable<MyRatingResponseDto>>> GetMine()
    {
        var userId = CurrentUserId;

        var ratings = await _db.Ratings
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.Score)
            .Select(r => new MyRatingResponseDto
            {
                MovieId = r.MovieId,
                Title = r.Movie.Title,
                Director = r.Movie.Director,
                ReleaseYear = r.Movie.ReleaseYear,
                Score = r.Score
            })
            .ToListAsync();

        return Ok(ratings);
    }

    [HttpDelete]
    public async Task<IActionResult> Delete(int movieId)
    {
        var userId = CurrentUserId;

        var rating = await _db.Ratings
            .SingleOrDefaultAsync(r => r.UserId == userId && r.MovieId == movieId);

        if (rating is null)
            return NotFound();

        _db.Ratings.Remove(rating);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}
