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
[Route("api/top-ten")]
public class TopTenController : ControllerBase
{
    private readonly AppDbContext _db;

    public TopTenController(AppDbContext db)
    {
        _db = db;
    }

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TopTenEntryResponseDto>>> GetMyList()
    {
        return Ok(await BuildListAsync(CurrentUserId));
    }

    [HttpPut("{position:int}")]
    public async Task<ActionResult<IEnumerable<TopTenEntryResponseDto>>> SetPosition(
        int position, SetTopTenEntryDto dto)
    {
        if (position is < 1 or > 10)
            return BadRequest("Position must be between 1 and 10.");

        if (!await _db.Movies.AnyAsync(m => m.Id == dto.MovieId))
            return NotFound($"Movie {dto.MovieId} does not exist.");

        var userId = CurrentUserId;
        var entries = await _db.TopTenEntries
            .Where(t => t.UserId == userId)
            .ToListAsync();

        var moving = entries.FirstOrDefault(e => e.MovieId == dto.MovieId);
        var occupant = entries.FirstOrDefault(e => e.Position == position);

        // Already sitting where requested — nothing to do.
        if (moving is not null && moving.Position == position)
            return Ok(await BuildListAsync(userId));

        // New movie dropping into a free slot — no shifting required.
        if (moving is null && occupant is null)
        {
            _db.TopTenEntries.Add(new TopTenEntry
            {
                UserId = userId,
                MovieId = dto.MovieId,
                Position = position
            });
            await _db.SaveChangesAsync();
            return Ok(await BuildListAsync(userId));
        }

        var finalPositions = new Dictionary<TopTenEntry, int>();
        var toDelete = new List<TopTenEntry>();

        if (moving is not null)
        {
            // Move within the list: shift only the span between old and new position.
            var oldPos = moving.Position;
            if (oldPos < position)
            {
                foreach (var e in entries.Where(e => e.Position > oldPos && e.Position <= position && e != moving))
                    finalPositions[e] = e.Position - 1;
            }
            else
            {
                foreach (var e in entries.Where(e => e.Position >= position && e.Position < oldPos && e != moving))
                    finalPositions[e] = e.Position + 1;
            }
            finalPositions[moving] = position;
        }
        else
        {
            // Insert a new movie at an occupied position: push everything from
            // `position` onward up by one; anything past 10 falls off the list.
            foreach (var e in entries.Where(e => e.Position >= position))
            {
                var next = e.Position + 1;
                if (next > 10)
                    toDelete.Add(e);
                else
                    finalPositions[e] = next;
            }
        }

        await using var tx = await _db.Database.BeginTransactionAsync();

        // Phase 1: park every entry whose position changes in negative space, so
        // the (UserId, Position) unique index can't be violated mid-rewrite.
        foreach (var e in finalPositions.Keys)
            e.Position -= 100;
        foreach (var e in toDelete)
            _db.TopTenEntries.Remove(e);
        await _db.SaveChangesAsync();

        // Phase 2: write the final positions and add the new entry if needed.
        foreach (var (entry, pos) in finalPositions)
            entry.Position = pos;
        if (moving is null)
        {
            _db.TopTenEntries.Add(new TopTenEntry
            {
                UserId = userId,
                MovieId = dto.MovieId,
                Position = position
            });
        }
        await _db.SaveChangesAsync();

        await tx.CommitAsync();

        return Ok(await BuildListAsync(userId));
    }

    [HttpDelete("{position:int}")]
    public async Task<IActionResult> RemoveAt(int position)
    {
        var userId = CurrentUserId;
        var entry = await _db.TopTenEntries
            .SingleOrDefaultAsync(t => t.UserId == userId && t.Position == position);

        if (entry is null)
            return NotFound();

        _db.TopTenEntries.Remove(entry);
        await _db.SaveChangesAsync();

        return NoContent();
    }

    private async Task<List<TopTenEntryResponseDto>> BuildListAsync(int userId)
    {
        return await _db.TopTenEntries
            .Where(t => t.UserId == userId)
            .OrderBy(t => t.Position)
            .Select(t => new TopTenEntryResponseDto
            {
                Position = t.Position,
                MovieId = t.MovieId,
                Title = t.Movie.Title,
                Director = t.Movie.Director,
                ReleaseYear = t.Movie.ReleaseYear
            })
            .ToListAsync();
    }
}
