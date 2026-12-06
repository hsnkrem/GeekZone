import { api, requireAuth, currentUser, ApiError } from "../api.js";
import {
    mountNav, paintPoster, esc, formatDate,
    showLoading, showError, toast,
} from "../ui.js";

if (!requireAuth()) throw new Error("redirecting");
mountNav(null);

const root = document.getElementById("detail");
const movieId = Number(new URLSearchParams(location.search).get("id"));

// For a best-effort "this is my comment" check. The backend is the real
// authority on who may delete.
const me = currentUser();
const myUserName = me ? me.name : null;
const iAmAdmin = me ? me.role === "Admin" : false;

if (!movieId) {
    showError(root, "No movie id in the URL.");
    throw new Error("no id");
}

let currentRating = null; // number | null

async function load() {
    showLoading(root);
    try {
        const [movie, ratingResult] = await Promise.all([
            api.getMovie(movieId),
            api.getMyRating(movieId).catch((e) => {
                if (e instanceof ApiError && e.status === 404) return null; // not rated yet
                throw e;
            }),
        ]);
        currentRating = ratingResult ? ratingResult.score : null;
        render(movie);
        loadComments();
    } catch (err) {
        showError(root, err instanceof ApiError ? err.message : "Failed to load this movie.");
    }
}

function render(movie) {
    root.innerHTML = `
        <div class="detail">
            <div class="detail__poster"><div id="poster"></div></div>
            <div>
                <h1 class="detail__title">${esc(movie.title)}</h1>
                <div class="detail__sub">${esc(movie.director)} · ${movie.releaseYear}</div>
                <div class="tags">${movie.genres.map((g) => `<span class="tag">${esc(g)}</span>`).join("")}</div>

                <div class="ratingbox">
                    <div class="ratingbox__label">Your rating
                        <span class="ratingbox__value" id="rating-value"></span>
                    </div>
                    <div class="stars" id="stars"></div>
                    <div class="muted" style="font-size:.8rem;margin-top:6px">Right-click the stars to clear your rating.</div>
                </div>

                <button class="btn btn--ghost" id="add-top10">＋ Add to my Top 10</button>
                <div id="pos-picker"></div>
            </div>
        </div>

        <section class="section">
            <h2>Comments</h2>
            <div class="panel">
                <form id="comment-form">
                    <textarea class="input" id="comment-text" maxlength="2000" placeholder="Share your thoughts…"></textarea>
                    <div style="margin-top:10px"><button class="btn btn--primary btn--sm" type="submit">Post comment</button></div>
                    <div class="form-msg" id="comment-msg"></div>
                </form>
            </div>
            <div id="comments" class="section"></div>
        </section>
    `;

    paintPoster(document.getElementById("poster"), movie.title);
    renderStars();
    wireTop10(movie);
    wireCommentForm();
}

/* ---------- star rating (1–10) ---------- */

function renderStars() {
    const wrap = document.getElementById("stars");
    wrap.innerHTML = "";

    for (let i = 1; i <= 10; i++) {
        const b = document.createElement("button");
        b.className = "star";
        b.type = "button";
        b.textContent = "★";
        b.dataset.score = i;
        b.setAttribute("aria-label", `Rate ${i} out of 10`);
        b.addEventListener("mouseenter", () => paintStars(i));
        b.addEventListener("mouseleave", () => paintStars(0));
        b.addEventListener("click", () => submitRating(i));
        wrap.appendChild(b);
    }
    paintStars(0);
    updateRatingLabel();

    wrap.oncontextmenu = (e) => {
        e.preventDefault();
        if (currentRating) clearRating();
    };
}

function paintStars(previewTo) {
    document.querySelectorAll("#stars .star").forEach((star) => {
        const s = Number(star.dataset.score);
        star.classList.toggle("is-on", !previewTo && currentRating != null && s <= currentRating);
        star.classList.toggle("is-preview", previewTo > 0 && s <= previewTo);
    });
}

function updateRatingLabel() {
    document.getElementById("rating-value").textContent =
        currentRating ? `${currentRating}/10` : "not rated yet";
}

async function submitRating(score) {
    try {
        const result = await api.setRating(movieId, score);
        currentRating = result.score;
        updateRatingLabel();
        paintStars(0);
        toast(`Rated ${score}/10`);
    } catch (err) {
        toast(err instanceof ApiError ? err.message : "Could not save rating", "error");
    }
}

async function clearRating() {
    try {
        await api.deleteRating(movieId);
        currentRating = null;
        updateRatingLabel();
        paintStars(0);
        toast("Rating removed");
    } catch (err) {
        toast(err instanceof ApiError ? err.message : "Could not remove rating", "error");
    }
}

/* ---------- add to Top 10 ---------- */

function wireTop10(movie) {
    const btn = document.getElementById("add-top10");
    const picker = document.getElementById("pos-picker");

    btn.addEventListener("click", () => {
        if (picker.innerHTML !== "") {
            picker.innerHTML = "";
            return;
        }

        const label = document.createElement("div");
        label.className = "dim";
        label.style.marginTop = "12px";
        label.textContent = "Pick a slot (an occupied slot shifts the others down):";

        const row = document.createElement("div");
        row.className = "pospicker";
        for (let p = 1; p <= 10; p++) {
            const pb = document.createElement("button");
            pb.type = "button";
            pb.textContent = p;
            pb.addEventListener("click", async () => {
                try {
                    await api.setTopTen(p, movie.id);
                    picker.innerHTML = "";
                    toast(`Added at position ${p}`);
                } catch (err) {
                    toast(err instanceof ApiError ? err.message : "Could not update Top 10", "error");
                }
            });
            row.appendChild(pb);
        }
        picker.append(label, row);
    });
}

/* ---------- comments ---------- */

async function loadComments() {
    const box = document.getElementById("comments");
    showLoading(box, "Loading comments…");
    try {
        const comments = await api.getComments(movieId);
        if (!comments.length) {
            box.innerHTML = `<div class="state">No comments yet — be the first.</div>`;
            return;
        }
        box.innerHTML = "";
        const panel = document.createElement("div");
        panel.className = "panel";
        comments.forEach((c) => panel.appendChild(commentEl(c)));
        box.appendChild(panel);
    } catch (err) {
        showError(box, err instanceof ApiError ? err.message : "Failed to load comments.");
    }
}

function commentEl(c) {
    const el = document.createElement("div");
    el.className = "comment";
    el.innerHTML = `
        <div class="comment__head">
            <span class="comment__user">${esc(c.userName)}</span>
            <span class="comment__date">${formatDate(c.createdAt)}</span>
        </div>
        <div class="comment__body">${esc(c.text)}</div>
    `;

    if (iAmAdmin || (myUserName && c.userName === myUserName)) {
        const del = document.createElement("button");
        del.className = "comment__del";
        del.textContent = "Delete";
        del.addEventListener("click", async () => {
            if (!confirm("Delete this comment?")) return;
            try {
                await api.deleteComment(c.id);
                loadComments();
                toast("Comment deleted");
            } catch (err) {
                toast(err instanceof ApiError ? err.message : "Could not delete", "error");
            }
        });
        el.querySelector(".comment__head").appendChild(del);
    }
    return el;
}

function wireCommentForm() {
    const form = document.getElementById("comment-form");
    const text = document.getElementById("comment-text");
    const msg = document.getElementById("comment-msg");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const value = text.value.trim();
        msg.textContent = "";
        msg.className = "form-msg";
        if (!value) {
            msg.textContent = "Write something first.";
            msg.className = "form-msg form-msg--error";
            return;
        }
        try {
            await api.addComment(movieId, value);
            text.value = "";
            loadComments();
            toast("Comment posted");
        } catch (err) {
            msg.textContent = err instanceof ApiError ? err.message : "Could not post comment.";
            msg.className = "form-msg form-msg--error";
        }
    });
}

load();
