import { api, requireAuth, currentUser, ApiError } from "../api.js";
import { mountNav, makePoster, esc, showLoading, showError, showEmpty } from "../ui.js";

if (!requireAuth()) throw new Error("redirecting");
mountNav("profile");

const me = currentUser();
if (me && me.name) document.getElementById("greeting").textContent = `${me.name}'s profile`;

const miniTop = document.getElementById("mini-top-ten");
const ratingsEl = document.getElementById("my-ratings");

async function loadTopTen() {
    showLoading(miniTop);
    try {
        const entries = await api.getTopTen();
        if (!entries.length) {
            showEmpty(miniTop, "You haven't ranked any movies yet.");
            return;
        }
        const scroller = document.createElement("div");
        scroller.className = "scroller";
        entries
            .sort((a, b) => a.position - b.position)
            .forEach((e) => {
                const card = document.createElement("a");
                card.className = "movie-card";
                card.href = `movie.html?id=${e.movieId}`;
                const p = makePoster(e.title);
                card.appendChild(p);
                const t = document.createElement("div");
                t.className = "movie-card__title";
                t.textContent = `#${e.position} · ${e.title}`;
                const y = document.createElement("div");
                y.className = "movie-card__year";
                y.textContent = e.releaseYear;
                card.append(t, y);
                scroller.appendChild(card);
            });
        miniTop.innerHTML = "";
        miniTop.appendChild(scroller);
    } catch (err) {
        showError(miniTop, err instanceof ApiError ? err.message : "Failed to load your Top 10.");
    }
}

async function loadRatings() {
    showLoading(ratingsEl);
    try {
        const ratings = await api.getMyRatings();
        if (!ratings.length) {
            showEmpty(ratingsEl, "You haven't rated any movies yet.");
            return;
        }
        const panel = document.createElement("div");
        panel.className = "panel";
        ratings.forEach((r) => {
            const line = document.createElement("a");
            line.className = "comment";
            line.href = `movie.html?id=${r.movieId}`;
            line.style.display = "flex";
            line.style.alignItems = "center";
            line.style.justifyContent = "space-between";
            line.style.color = "inherit";
            line.innerHTML = `
                <span>
                    <span class="comment__user">${esc(r.title)}</span>
                    <span class="comment__date">${esc(r.director)} · ${r.releaseYear}</span>
                </span>
                <span style="color:var(--accent);font-weight:800">${r.score}/10</span>
            `;
            panel.appendChild(line);
        });
        ratingsEl.innerHTML = "";
        ratingsEl.appendChild(panel);
    } catch (err) {
        showError(ratingsEl, err instanceof ApiError ? err.message : "Failed to load your ratings.");
    }
}

loadTopTen();
loadRatings();
