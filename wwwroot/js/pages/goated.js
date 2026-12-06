import { api, requireAuth, ApiError } from "../api.js";
import { mountNav, makePoster, esc, showLoading, showError, showEmpty } from "../ui.js";

if (!requireAuth()) throw new Error("redirecting");
mountNav("goated");

const board = document.getElementById("board");

function row(movie, rank) {
    const el = document.createElement("a");
    el.className = "goatrow";
    el.href = `movie.html?id=${movie.movieId}`;
    el.style.color = "inherit";

    const rankEl = document.createElement("div");
    rankEl.className = "goatrow__rank";
    rankEl.textContent = rank;

    const posterWrap = document.createElement("div");
    posterWrap.className = "goatrow__poster";
    posterWrap.appendChild(makePoster(movie.title));

    const body = document.createElement("div");
    body.className = "goatrow__body";
    body.innerHTML = `
        <div class="goatrow__title">${esc(movie.title)}</div>
        <div class="goatrow__meta">${esc(movie.director)} · ${movie.releaseYear}</div>
    `;

    const count = document.createElement("div");
    count.className = "goatrow__count";
    const users = movie.pickCount === 1 ? "user" : "users";
    count.innerHTML = `<b>${movie.pickCount}</b> ${users}`;
    count.title = `Picked by ${movie.pickCount} ${users}`;

    el.append(rankEl, posterWrap, body, count);
    return el;
}

async function load() {
    showLoading(board);
    try {
        const movies = await api.getGoated();
        if (!movies.length) {
            showEmpty(board, "No one has built a Top 10 yet. Be the first!");
            return;
        }
        const wrap = document.createElement("div");
        wrap.className = "goated";
        movies.forEach((m, i) => wrap.appendChild(row(m, i + 1)));
        board.innerHTML = "";
        board.appendChild(wrap);
    } catch (err) {
        showError(board, err instanceof ApiError ? err.message : "Failed to load the leaderboard.");
    }
}

load();
