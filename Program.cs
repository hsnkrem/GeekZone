using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.EntityFrameworkCore;
using GeekZone.Data;

var builder = WebApplication.CreateBuilder(args);

// 3. Load local-only settings (real JWT key, etc.) BEFORE anything reads Configuration.
//    optional: true  -> app still starts if the file is missing (e.g. on a fresh clone / CI).
//    reloadOnChange: true -> edits are picked up without a restart, same as the other JSON sources.
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);

// Add services to the container.

builder.Services.AddControllers();

// 1. Swagger / OpenAPI document generation.
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// 2. Database context (SQLite, file next to the app).
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite("Data Source=GeekZone.db"));

// 4. JWT Bearer authentication.
var jwtKey = builder.Configuration["Jwt:Key"] ?? string.Empty;

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

// Seed the fixed movie catalog on startup (no-op once the Movies table is populated).
await DbSeeder.SeedMoviesAsync(app.Services);

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

// Serve the static frontend from wwwroot. UseDefaultFiles rewrites "/" to
// "/index.html"; UseStaticFiles actually returns the file bytes.
app.UseDefaultFiles();
app.UseStaticFiles();

// 5. Middleware order: authentication first (who are you?), then authorization
//    (are you allowed?), then the controller endpoints.
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Any unmatched non-API route (e.g. a hard refresh on movie.html) falls back to
// the login page rather than a raw 404.
app.MapFallbackToFile("index.html");

app.Run();
