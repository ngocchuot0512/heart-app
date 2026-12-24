// Router hash đơn giản: #/duong-dan?query
const routes = [];
export const route = (pattern, def) => routes.push({ re: new RegExp("^" + pattern.replace(/:\w+/g, "([^/]+)") + "$"), ...def });

export function current() {
  const raw = location.hash.slice(1) || "/";
  const [path, qs] = raw.split("?");
  return { path: path || "/", query: Object.fromEntries(new URLSearchParams(qs || "")) };
}
export function match(path) {
  for (const r of routes) { const m = path.match(r.re); if (m) return { ...r, params: m.slice(1).map(decodeURIComponent) }; }
  return null;
}
export const navigate = (to) => { if (location.hash === "#" + to) window.dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = to; };
