import { api, requireAuth, ApiError } from "../api.js";
import { mountNav, makePoster, esc, showLoading, showError, showEmpty } from "../ui.js";

if (!requireAuth()) throw new Error("redirecting");
mountNav("movies");

const content = document.getElementById("content");
const search = document.getElementById("search");

function movieCard(m) {
    const a = document.createElement("a");
    a.className = "movie-card";
    a.href = `movie.html?id=${m.id}`;
    a.appendChild(makePoster(m.title));
    const t = document.createElement("div");
    t.className = "movie-card__title";
    t.textContent = m.title;
    const y = document.createElement("div");
    y.className = "movie-card__year";
    y.textContent = m.releaseYear;
    a.append(t, y);
    return a;
}

/** Group the full catalogue into a few themed rows for the browse view. */
function buildRows(movies) {
    const byGenre = (g) => movies.filter((m) => m.genres.includes(g));
    const rows = [
        ["Drama", byGenre("Drama")],
        ["Action & Adventure", movies.filter((m) => m.genres.some((g) => g === "Action" || g === "Adventure"))],
        ["Crime & Thriller", movies.filter((m) => m.genres.some((g) => g === "Crime" || g === "Thriller"))],
        ["Comedy", byGenre("Comedy")],
        ["Sci-Fi & Fantasy", movies.filter((m) => m.genres.some((g) => g === "Fantasy" || g === "Sci-Fi"))],
        ["Animation", byGenre("Animation")],
        ["Every movie A–Z", [...movies].sort((a, b) => a.title.localeCompare(b.title))],
    ];
    return rows.filter(([, list]) => list.length);
}

function renderRows(movies) {
    content.innerHTML = "";
    for (const [label, list] of buildRows(movies)) {
        const section = document.createElement("section");
        section.className = "section";
        const h = document.createElement("h2");
        h.textContent = `${label} `;
        const small = document.createElement("span");
        small.className = "muted";
        small.style.fontWeight = "400";
        small.style.fontSize = ".85rem";
        small.textContent = `· ${list.length}`;
        h.appendChild(small);
        const scroller = document.createElement("div");
        scroller.className = "scroller";
        list.forEach((m) => scroller.appendChild(movieCard(m)));
        section.append(h, scroller);
        content.appendChild(section);
    }
}

function renderResults(movies, query) {
    content.innerHTML = "";
    const h = document.createElement("h2");
    h.textContent = `Results for “${query}” · ${movies.length}`;
    content.appendChild(h);
    if (!movies.length) {
        showEmpty(content.appendChild(document.createElement("div")), "No movies matched that title.");
        return;
    }
    const grid = document.createElement("div");
    grid.className = "grid section";
    movies.forEach((m) => grid.appendChild(movieCard(m)));
    content.appendChild(grid);
}

let allMovies = [];

async function loadAll() {
    showLoading(content);
    try {
        allMovies = await api.getMovies();
        renderRows(allMovies);
    } catch (err) {
        showError(content, err instanceof ApiError ? err.message : "Failed to load movies.");
    }
}

let searchTimer = null;
search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    const q = search.value.trim();
    searchTimer = setTimeout(async () => {
        if (!q) {
            renderRows(allMovies);
            return;
        }
        showLoading(content, "Searching…");
        try {
            const results = await api.searchMovies(q);
            renderResults(results, q);
        } catch (err) {
            showError(content, err instanceof ApiError ? err.message : "Search failed.");
        }
    }, 250);
});

loadAll();
