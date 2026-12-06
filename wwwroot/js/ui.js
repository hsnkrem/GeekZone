// ============================================================
//  ui.js — shared rendering helpers (nav, posters, toasts, states)
// ============================================================

import { logout } from "./api.js";

/* ---------- text helpers ---------- */

export function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
}

export function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

/* ---------- deterministic poster placeholder ----------
   Same title -> same colours, every time. We hash the title into a
   base hue, build a two-stop diagonal gradient in a dark, muted band
   so it always sits well on the black theme, and show one big glyph. */

function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

const ARTICLES = new Set(["the", "a", "an", "il", "la", "le", "les", "el", "les", "das", "der", "die", "un", "une"]);

function posterGlyph(title) {
    const words = String(title).trim().split(/\s+/);
    const first = words.find((w) => !ARTICLES.has(w.toLowerCase())) || words[0] || "?";
    const letter = (first.match(/[a-z0-9]/i) || ["?"])[0];
    return letter.toUpperCase();
}

/** Fill a container element with a poster placeholder for `title`. */
export function paintPoster(el, title) {
    const h = hashString(title || "?");
    const hue1 = h % 360;
    const hue2 = (hue1 + 35 + ((h >> 9) % 55)) % 360;
    el.classList.add("poster");
    el.style.background =
        `linear-gradient(140deg, hsl(${hue1} 48% 32%), hsl(${hue2} 55% 16%))`;
    el.textContent = posterGlyph(title);
    el.setAttribute("aria-label", title || "");
}

/** Build a <div class="poster"> for `title`. */
export function makePoster(title) {
    const el = document.createElement("div");
    paintPoster(el, title);
    return el;
}

/* ---------- nav bar ---------- */

const NAV_LINKS = [
    { href: "movies.html", label: "Movies", key: "movies" },
    { href: "goated.html", label: "GOATED", key: "goated" },
    { href: "top-ten.html", label: "My Top 10", key: "top-ten" },
    { href: "profile.html", label: "My Profile", key: "profile" },
];

export function mountNav(activeKey) {
    const header = document.querySelector("[data-nav]");
    if (!header) return;
    header.className = "nav";
    header.innerHTML =
        `<a class="nav__brand" href="movies.html">GeekZone<span class="dot">.</span></a>` +
        NAV_LINKS.map(
            (l) =>
                `<a class="nav__link${l.key === activeKey ? " is-active" : ""}" href="${l.href}">${l.label}</a>`
        ).join("") +
        `<span class="nav__spacer"></span>` +
        `<button class="btn btn--ghost btn--sm" data-logout>Log out</button>`;
    header.querySelector("[data-logout]").addEventListener("click", logout);
}

/* ---------- loading / error states ---------- */

export function showLoading(el, text = "Loading…") {
    el.innerHTML = `<div class="state"><span class="spinner"></span>${esc(text)}</div>`;
}

export function showError(el, message) {
    el.innerHTML = `<div class="state state--error">⚠ ${esc(message)}</div>`;
}

export function showEmpty(el, message) {
    el.innerHTML = `<div class="state">${esc(message)}</div>`;
}

/* ---------- toast ---------- */

let toastEl = null;
let toastTimer = null;

export function toast(message, kind = "") {
    if (!toastEl) {
        toastEl = document.createElement("div");
        document.body.appendChild(toastEl);
    }
    toastEl.className = `toast${kind ? " toast--" + kind : ""}`;
    toastEl.textContent = message;
    // force reflow so the transition re-runs
    void toastEl.offsetWidth;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 2600);
}
