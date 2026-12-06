using System.Security.Claims;
using GeekZone.Data;
using GeekZone.DTOs;
using GeekZone.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GeekZone.Controllers;

[ApiController]
[Route("api")]
public class CommentsController : ControllerBase
{
    private readonly AppDbContext _db;

    public CommentsController(AppDbContext db)
    {
        _db = db;
    }

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("movies/{movieId:int}/comments")]
    [AllowAnonymous]
    public async Task<ActionResult<IEnumerable<CommentResponseDto>>> GetForMovie(int movieId)
    {
        if (!await _db.Movies.AnyAsync(m => m.Id == movieId))
            return NotFound($"Movie {movieId} does not exist.");

        var comments = await _db.Comments
            .Where(c => c.MovieId == movieId)
            .OrderByDescending(c => c.CreatedAt)
            .Select(c => new CommentResponseDto
            {
                Id = c.Id,
                MovieId = c.MovieId,
                UserName = c.User.Name,
                Text = c.Text,
                CreatedAt = c.CreatedAt
            })
            .ToListAsync();

        return Ok(comments);
    }

    [HttpPost("movies/{movieId:int}/comments")]
    [Authorize]
    public async Task<ActionResult<CommentResponseDto>> Create(int movieId, CreateCommentDto dto)
    {
        if (!await _db.Movies.AnyAsync(m => m.Id == movieId))
            return NotFound($"Movie {movieId} does not exist.");

        var userId = CurrentUserId;

        var comment = new Comment
        {
            UserId = userId,
            MovieId = movieId,
            Text = dto.Text,
            CreatedAt = DateTime.UtcNow
        };

        _db.Comments.Add(comment);
        await _db.SaveChangesAsync();

        var userName = await _db.Users
            .Where(u => u.Id == userId)
            .Select(u => u.Name)
            .SingleAsync();

        var response = new CommentResponseDto
        {
            Id = comment.Id,
            MovieId = comment.MovieId,
            UserName = userName,
            Text = comment.Text,
            CreatedAt = comment.CreatedAt
        };

        return CreatedAtAction(nameof(GetForMovie), new { movieId }, response);
    }

    [HttpDelete("comments/{id:int}")]
    [Authorize]
    public async Task<IActionResult> Delete(int id)
    {
        var comment = await _db.Comments.SingleOrDefaultAsync(c => c.Id == id);
        if (comment is null)
            return NotFound();

        // Resource-based check: only the author or an Admin may delete.
        var isAuthor = comment.UserId == CurrentUserId;
        var isAdmin = User.IsInRole(nameof(UserRole.Admin));
        if (!isAuthor && !isAdmin)
            return Forbid();

        _db.Comments.Remove(comment);
        await _db.SaveChangesAsync();

        return NoContent();
    }
}
