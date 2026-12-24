// Trung tâm kiến thức: danh mục, tìm kiếm, bài viết chi tiết, bài liên quan, nguồn tham khảo.
import { $, $$, ic, icons, esc, DISCLAIMER } from "../ui.js";
import { ARTICLES, CATEGORIES, catLabel } from "../data/articles.js";
import { navigate } from "../router.js";

const strip = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const flat = (a) => strip([a.title, a.summary, ...a.body.flatMap((b) => [b.h || "", ...(b.p || []), ...(b.ul || [])])].join(" "));

export function renderKnowledge({ view, params, query, framed }) {
  const slug = params[0];
  if (slug) return renderArticle(view, slug, framed);

  const S = { q: query.q || "", cat: query.cat || "all" };
  view.innerHTML = `${framed ? "" : '<div class="pub-pad">'}
  <div class="page-head"><div><h1>Kiến thức tim mạch</h1><p>Nội dung dễ hiểu, có nguồn tham khảo từ các tổ chức y tế uy tín. Không thay thế lời khuyên của bác sĩ.</p></div></div>
  <div class="card kn-toolbar">
    <div class="search-box">${ic("search", "ic-sm")}<input class="input" id="kq" type="search" placeholder="Tìm bài viết…" value="${esc(S.q)}" aria-label="Tìm bài viết"></div>
    <div class="chips-row" role="tablist" aria-label="Danh mục">${[{ id: "all", label: "Tất cả" }, ...CATEGORIES].map((c) => `<button class="cat-chip" role="tab" data-cat="${c.id}">${c.label}</button>`).join("")}</div>
  </div>
  <div id="klist" class="art-grid"></div>
  ${framed ? "" : "</div>"}`;

  function draw() {
    const q = strip(S.q.trim());
    const list = ARTICLES.filter((a) => (S.cat === "all" || a.category === S.cat) && (!q || flat(a).includes(q)));
    $$(".cat-chip", view).forEach((b) => { const on = b.dataset.cat === S.cat; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    $("#klist", view).innerHTML = list.length ? list.map((a) => `<a class="card edu-card link-card" href="#/knowledge/${a.slug}"><span class="edu-cover ${a.tone}">${ic(a.icon, "ic-lg")}</span>
      <div class="meta"><span class="badge teal">${catLabel(a.category)}</span><span class="muted">${a.readMin} phút đọc</span></div><h3>${esc(a.title)}</h3><p>${esc(a.summary)}</p></a>`).join("")
      : `<div class="card" style="grid-column:1/-1"><div class="empty"><div class="tile-icon">${ic("search-x")}</div><h3>Không tìm thấy bài viết</h3><p>Thử từ khóa khác hoặc chọn “Tất cả”.</p></div></div>`;
    icons();
  }
  $("#kq", view).oninput = (e) => { S.q = e.target.value; draw(); };
  $$(".cat-chip", view).forEach((b) => b.onclick = () => { S.cat = b.dataset.cat; draw(); });
  draw();
}

function renderArticle(view, slug, framed) {
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a) {
    view.innerHTML = `<div class="card"><div class="empty"><div class="tile-icon amber">${ic("file-question")}</div><h3>Không tìm thấy bài viết</h3><a class="btn btn-outline" href="#/knowledge">Về trang kiến thức</a></div></div>`;
    return;
  }
  const related = ARTICLES.filter((x) => x.slug !== a.slug).sort((x, y) => (y.category === a.category) - (x.category === a.category)).slice(0, 3);
  view.innerHTML = `${framed ? "" : '<div class="pub-pad">'}
  <article class="article">
    <div class="crumbs"><a href="#/knowledge">Kiến thức tim mạch</a> / ${catLabel(a.category)}</div>
    <div class="art-head"><span class="edu-cover ${a.tone}">${ic(a.icon, "ic-lg")}</span><div><span class="badge teal">${catLabel(a.category)}</span><h1>${esc(a.title)}</h1><p class="muted">${a.readMin} phút đọc · ${esc(a.summary)}</p></div></div>
    <div class="card art-body">${a.body.map((b) => `${b.h ? `<h2>${esc(b.h)}</h2>` : ""}${(b.p || []).map((t) => `<p>${esc(t)}</p>`).join("")}${b.ul ? `<ul>${b.ul.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}`).join("")}
      <div class="alert alert-info" style="margin-top:24px">${ic("info")}<div>${esc(DISCLAIMER.replace("Kết quả chỉ", "Nội dung này chỉ").replace("hỗ trợ sàng lọc, ", ""))}</div></div></div>
    <div class="card sources"><h3>${ic("library", "ic-sm")} Nguồn tham khảo</h3><ul>${a.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ${ic("external-link", "ic-sm")}</a></li>`).join("")}</ul></div>
    <div class="block-head"><h2>Bài viết liên quan</h2></div>
    <div class="art-grid">${related.map((r) => `<a class="card edu-card link-card" href="#/knowledge/${r.slug}"><span class="edu-cover ${r.tone}">${ic(r.icon, "ic-lg")}</span><span class="badge teal">${catLabel(r.category)}</span><h3>${esc(r.title)}</h3><p>${esc(r.summary)}</p></a>`).join("")}</div>
  </article>${framed ? "" : "</div>"}`;
}
