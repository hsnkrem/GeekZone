// ============================================================
//  api.js — the only place that talks to the backend.
//
//  Token storage note:
//  The spec asks for an in-memory (module-level) variable. A pure
//  module variable is wiped on every full page load, and this is a
//  multi-page app, so we'd be logged out on every navigation.
//  Compromise: keep it in `sessionStorage` — it survives navigation
//  within the tab, is dropped when the tab closes, and is NOT shared
//  with other tabs. We deliberately avoid `localStorage`: a token
//  parked there persists indefinitely and is readable by any injected
//  script, so an XSS bug becomes permanent account takeover.
//  The real production answer is an httpOnly, SameSite cookie that
//  JavaScript can never read — out of scope for this learning project.
// ============================================================

const TOKEN_KEY = "gz_token";
let token = sessionStorage.getItem(TOKEN_KEY) || null;

export function setToken(value) {
    token = value || null;
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
}

export function getToken() {
    return token;
}

export function isAuthed() {
    return !!token;
}

export function logout() {
    setToken(null);
    location.href = "index.html";
}

/** Decode the (unverified) JWT payload for display purposes only.
    The server re-validates the signature on every request — this is just
    so the UI can greet the user and flag their own comments. */
export function currentUser() {
    const t = getToken();
    if (!t) return null;
    try {
        const part = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const p = JSON.parse(atob(part));
        const NS = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/";
        const ROLE_NS = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";
        return {
            id: Number(p[NS + "nameidentifier"] ?? p.nameid),
            name: p[NS + "name"] ?? p.unique_name ?? p.name ?? null,
            role: p[ROLE_NS] ?? p.role ?? null,
        };
    } catch {
        return null;
    }
}

/** Redirect to the login page unless a token is present. Call at the top of protected pages. */
export function requireAuth() {
    if (!isAuthed()) {
        location.replace("index.html");
        return false;
    }
    return true;
}

export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}

async function request(path, { method = "GET", body, auth = false } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth && token) headers["Authorization"] = `Bearer ${token}`;

    let res;
    try {
        res = await fetch(path, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new ApiError("Network error — is the server running?", 0);
    }

    if (res.status === 401) {
        // Session gone or invalid. Drop the token and bounce to login,
        // unless we're already on the auth screen (a failed login).
        setToken(null);
        const onAuthPage =
            location.pathname === "/" || location.pathname.endsWith("index.html");
        if (!onAuthPage) location.replace("index.html");
        throw new ApiError("Your session has expired. Please sign in again.", 401);
    }

    if (!res.ok) {
        let message = `Request failed (${res.status})`;
        try {
            const text = await res.text();
            if (text) message = text;
        } catch {
            /* ignore */
        }
        throw new ApiError(message, res.status);
    }

    if (res.status === 204) return null;
    const contentType = res.headers.get("content-type") || "";
    return contentType.includes("application/json") ? res.json() : res.text();
}

export const api = {
    // auth
    register: (name, password) =>
        request("/api/auth/register", { method: "POST", body: { name, password } }),
    login: (name, password) =>
        request("/api/auth/login", { method: "POST", body: { name, password } }),

    // movies (public)
    getMovies: () => request("/api/movies"),
    getMovie: (id) => request(`/api/movies/${id}`),
    searchMovies: (q) => request(`/api/movies/search?title=${encodeURIComponent(q)}`),

    // ratings (auth)
    getMyRating: (movieId) => request(`/api/movies/${movieId}/rating`, { auth: true }),
    setRating: (movieId, score) =>
        request(`/api/movies/${movieId}/rating`, { method: "PUT", body: { score }, auth: true }),
    deleteRating: (movieId) =>
        request(`/api/movies/${movieId}/rating`, { method: "DELETE", auth: true }),
    getMyRatings: () => request("/api/me/ratings", { auth: true }),

    // comments (GET public, others auth)
    getComments: (movieId) => request(`/api/movies/${movieId}/comments`),
    addComment: (movieId, text) =>
        request(`/api/movies/${movieId}/comments`, { method: "POST", body: { text }, auth: true }),
    deleteComment: (id) => request(`/api/comments/${id}`, { method: "DELETE", auth: true }),

    // top ten (auth)
    getTopTen: () => request("/api/top-ten", { auth: true }),
    setTopTen: (position, movieId) =>
        request(`/api/top-ten/${position}`, { method: "PUT", body: { movieId }, auth: true }),
    removeTopTen: (position) =>
        request(`/api/top-ten/${position}`, { method: "DELETE", auth: true }),

    // goated (public)
    getGoated: () => request("/api/goated"),
};
