import { api, requireAuth, ApiError } from "../api.js";
import { mountNav, makePoster, esc, showLoading, showError, toast } from "../ui.js";

if (!requireAuth()) throw new Error("redirecting");
mountNav("top-ten");

const listEl = document.getElementById("list");

let entries = []; // [{ position, movieId, title, director, releaseYear }]
let dragFrom = null; // position being dragged

async function load() {
    showLoading(listEl);
    try {
        entries = await api.getTopTen();
        render();
    } catch (err) {
        showError(listEl, err instanceof ApiError ? err.message : "Failed to load your Top 10.");
    }
}

function byPosition(p) {
    return entries.find((e) => e.position === p) || null;
}

function render() {
    const container = document.createElement("div");
    container.className = "ranklist";

    for (let pos = 1; pos <= 10; pos++) {
        const entry = byPosition(pos);
        container.appendChild(entry ? filledRow(pos, entry) : emptyRow(pos));
    }

    listEl.innerHTML = "";
    listEl.appendChild(container);
}

function emptyRow(pos) {
    const row = document.createElement("div");
    row.className = "rankrow is-empty";
    row.dataset.position = pos;
    row.innerHTML = `
        <div class="rankrow__num">${pos}</div>
        <div>Empty — <a href="movies.html">add a movie</a></div>
    `;
    attachDropTarget(row, pos);
    return row;
}

function filledRow(pos, entry) {
    const row = document.createElement("div");
    row.className = "rankrow is-filled";
    row.draggable = true;
    row.dataset.position = pos;

    const num = document.createElement("div");
    num.className = "rankrow__num";
    num.textContent = pos;

    const posterWrap = document.createElement("div");
    posterWrap.className = "rankrow__poster";
    posterWrap.appendChild(makePoster(entry.title));

    const body = document.createElement("div");
    body.innerHTML = `
        <div class="rankrow__title">${esc(entry.title)}</div>
        <div class="rankrow__meta">${esc(entry.director)} · ${entry.releaseYear}</div>
    `;

    const handle = document.createElement("div");
    handle.className = "rankrow__handle";
    handle.textContent = "⠿";
    handle.title = "Drag to reorder";

    const remove = document.createElement("button");
    remove.className = "rankrow__remove";
    remove.textContent = "✕";
    remove.title = "Remove from list";
    remove.addEventListener("click", () => removeAt(pos));

    row.append(num, posterWrap, body, handle, remove);

    row.addEventListener("dragstart", (e) => {
        dragFrom = pos;
        row.classList.add("is-dragging");
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(pos)); // Firefox needs a payload
    });
    row.addEventListener("dragend", () => {
        dragFrom = null;
        row.classList.remove("is-dragging");
        document.querySelectorAll(".rankrow.is-over").forEach((r) => r.classList.remove("is-over"));
    });

    attachDropTarget(row, pos);
    return row;
}

function attachDropTarget(row, pos) {
    row.addEventListener("dragover", (e) => {
        if (dragFrom == null || dragFrom === pos) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        row.classList.add("is-over");
    });
    row.addEventListener("dragleave", () => row.classList.remove("is-over"));
    row.addEventListener("drop", async (e) => {
        e.preventDefault();
        row.classList.remove("is-over");
        const from = dragFrom;
        if (from == null || from === pos) return;
        await moveEntry(from, pos);
    });
}

async function moveEntry(fromPos, toPos) {
    const moving = byPosition(fromPos);
    if (!moving) return;

    // optimistic: reflect the move locally, then confirm with the server
    listEl.style.opacity = "0.6";
    try {
        entries = await api.setTopTen(toPos, moving.movieId);
        render();
        toast(`Moved “${moving.title}” to #${toPos}`);
    } catch (err) {
        toast(err instanceof ApiError ? err.message : "Could not reorder", "error");
        await load();
    } finally {
        listEl.style.opacity = "";
    }
}

async function removeAt(pos) {
    const entry = byPosition(pos);
    if (!entry || !confirm(`Remove “${entry.title}” from your Top 10?`)) return;
    try {
        await api.removeTopTen(pos);
        entries = entries.filter((e) => e.position !== pos);
        render();
        toast("Removed");
    } catch (err) {
        toast(err instanceof ApiError ? err.message : "Could not remove", "error");
    }
}

load();
