# GeekZone

GeekZone is a movie rating web application built with ASP.NET Core. Users can browse a catalog of movies, rate them, leave comments, and build a personal Top 10 list.

This project was built as part of my journey to learn .NET backend development.

## Features

- Browse a catalog of about 250 seeded movies
- Register and log in (JWT authentication)
- Rate a movie (one rating per user per movie)
- Comment on movies (comments are separate from ratings)
- Manage a personal Top 10 list, reordered with drag and drop
- Dark, X-style user interface with horizontal movie lists and a separate page for each movie

## Tech Stack

- C# and .NET 10
- ASP.NET Core Web API (Controllers)
- Entity Framework Core with SQLite
- JWT authentication
- DTOs to avoid exposing internal entities
- Static front end (HTML, CSS, JavaScript) served from `wwwroot`

## Project Structure

```
GeekZone/
  Controllers/      API controllers
  DTOs/             Data transfer objects
  Data/             DbContext, DbSeeder, and the movie seed file
  Migrations/       EF Core migrations
  wwwroot/          Front end (pages, css, js)
  Program.cs        Application startup and service registration
```

## Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- EF Core command line tool (version 10):

```bash
dotnet tool install --global dotnet-ef --version 10.0.11
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/hsnkrem/GeekZone.git
cd GeekZone
```

### 2. Create the secrets file

The JWT secret key is **not** included in the repository. Create a file named `appsettings.Local.json` in the project folder (next to `Program.cs`) with your own key:

```json
{
  "Jwt": {
    "Key": "put-a-long-random-secret-of-at-least-32-characters-here"
  }
}
```

This file is listed in `.gitignore`, so it will never be committed.

### 3. Create the database

The SQLite database file is also not included. Create it from the migrations:

```bash
dotnet ef database update
```

### 4. Run the application

```bash
dotnet run
```

The console prints the local address (for example `http://localhost:5xxx`). Open it in your browser.

> Run the commands from the project folder. The SQLite connection string uses a relative path, so the database file is created in the folder you run the command from.

## Troubleshooting

| Problem | Cause | Fix |
|---|---|---|
| `no such table` error | The database was not created, or the app opened a different empty database file | Run `dotnet ef database update` from the project folder, then run the app from the same folder |
| HTTP 500 on login | The JWT key is missing | Create `appsettings.Local.json` as shown above |
| `ef` command not found | The EF tool is not installed | Install it with the `dotnet tool install` command above, and call it as `dotnet ef` |

## License

This project is for learning purposes.