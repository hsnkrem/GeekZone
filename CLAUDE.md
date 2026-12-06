# Project Context

I'm a junior developer with solid experience in ASP.NET Core Minimal API, EF Core, and JWT authentication (built three prior projects: LibraryApi, TaskManagerApi, TicketApp). This project is intentionally different: I want to learn **Controller-based Web API** (not Minimal API), since many real-world .NET jobs still use it.

## Project Summary

A movie rating and review app (inspired by Letterboxd), scoped to a fixed catalog of ~250 well-known movies. Users can:
- Rate any movie from 1–10 (one rating per user per movie, editable)
- Comment on any movie, independently of rating (comments and ratings are separate entities, not bundled)
- Build a personal, manually ordered Top 10 list (positions 1–10), with support for reordering a single entry (which shifts other entries automatically)
- View an aggregated "most-picked" list, derived from how often each movie appears across all users' personal Top 10 lists

## How I want you to work with me

- **This is critical: explain every small step in detail before or as you do it.** I want to understand the reasoning, not just see working code. Don't just say "done" — explain what you did and why, especially for anything involving Controllers, since that's new to me.
- Work in small, isolated steps. Never generate more than one logical piece at a time (e.g., "just the Movie entity," "just the seed data," "just the reordering logic for Top 10" — these should be separate steps, not combined).
- Use **Controllers** (`[ApiController]`, `ControllerBase`, action methods), not Minimal API endpoints. Explain Controller-specific concepts as they come up (routing attributes, model binding differences, `IActionResult` vs typed results) since I've only used Minimal API before.
- Project structure: `Models/` for entities, `Data/` for `AppDbContext`, `Controllers/` for API controllers (this replaces the `Endpoints/` folder pattern from my prior Minimal API projects), `DTOs/` for request/response DTOs.
- Keep secrets (JWT key) out of source control, same pattern as my prior projects: empty placeholder in `appsettings.json`, real value in `appsettings.Local.json` (gitignored), read via `IConfiguration`.
- Don't introduce advanced patterns (MediatR, CQRS, repository pattern, AutoMapper) unless I explicitly ask — I want to master Controllers and this domain's specific complexity (reordering, aggregation) first, not add unrelated architecture layers.
- If there's more than one reasonable way to implement something (especially the Top 10 reordering logic), briefly explain the alternatives and why you're picking one, before writing the code.

## What I already know (don't re-explain from scratch)

- C# fundamentals, EF Core (DbContext, migrations, relationships, Fluent API, DeleteBehavior)
- JWT authentication: claims, Bearer tokens, BCrypt password hashing
- Role-based and resource-based authorization
- DTOs and why they matter for security
- Minimal API routing and dependency injection

## What's new to me in this project (explain these thoroughly)

- Controller-based routing and `[ApiController]` conventions
- Composite unique constraints (one rating per user per movie; one Top 10 entry per user per position)
- Reordering logic for a manually-ranked list (moving one entry and shifting others)
- Database transactions (needed for safe multi-row updates during reordering)
- Aggregation queries (counting how often each movie appears across all users' Top 10 lists)
- Large-scale seed data (250 movies) — best practices for seeding without writing 250 lines by hand

## Design decisions already made (don't re-litigate these, just implement)

- Rating and Comment are separate entities, not combined into one "Review" entity
- One rating per (UserId, MovieId) — enforced at the database level, not just in application code
- Top 10 list uses a `Position` integer column (1–10), not a linked-list style structure
- Movies are seeded once at startup/migration, not created via API by users