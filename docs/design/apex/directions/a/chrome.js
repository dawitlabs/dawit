/* Shared chrome for Direction A: rail, phone strip, title-block footer, and the interactions. */
(function () {
  const S = window.SITE;
  const page = document.body.dataset.page; // "index" | "writing"
  const sheets = [
    ["A-00", "Index", "home.html", "index"],
    ["A-01", "Writing", "article.html", "writing"],
    ["A-02", "About", "home.html#about", "about"],
  ];

  document.querySelector(".rail").innerHTML = `
    <div>
      <a href="home.html" class="rail__name">${S.wordmark}</a>
      <p class="rail__role">Engineering notes</p>
    </div>
    <div class="sheets-wrap"><span class="sheets__marker" aria-hidden="true"></span>
    <ol class="sheets">
      ${sheets.map(([code, label, href, key]) => `<li><a class="sheet-link" href="${href}" ${key === page ? 'aria-current="page"' : ""}><span class="mono">${code}</span>${label}</a></li>`).join("")}
    </ol></div>
    <div>
      <div class="rail__tools">
        <button class="tool" type="button">${icon("search", 18)} Search <kbd>⌘K</kbd></button>
        <button class="tool" type="button" onclick="toggleTheme()">${icon("sun", 18)} Theme</button>
        <a class="tool" href="#">${icon("circle-user", 18)} Sign in</a>
      </div>
      <dl class="titleblock" style="margin-top:1.25rem">
        <div><dt>Drawn by</dt><dd>D. Worku</dd></div>
        <div><dt>Scale</dt><dd>1:1</dd></div>
        <div><dt>Set in</dt><dd>Geist</dd></div>
        <div><dt>Sheets</dt><dd>${String(window.ARTICLES.length).padStart(2, "0")}</dd></div>
      </dl>
    </div>`;

  document.querySelector(".tabs").innerHTML = `
    <a href="home.html" ${page === "index" ? 'aria-current="page"' : ""}><span class="mono">A-00</span>Index</a>
    <a href="article.html" ${page === "writing" ? 'aria-current="page"' : ""}><span class="mono">A-01</span>Writing</a>
    <button type="button">${icon("search", 18)}Search</button>
    <a href="home.html#about"><span class="mono">A-02</span>About</a>
    <a href="#">${icon("circle-user", 18)}Sign in</a>`;

  document.querySelector(".mobile-top").innerHTML = `
    <a href="home.html" class="rail__name">${S.wordmark}</a>
    <button class="tool" type="button" onclick="toggleTheme()" aria-label="Switch theme">${icon("sun", 18)}</button>`;

  document.querySelector(".foot").innerHTML = `
    <div><dt>Project</dt><dd class="big">${S.domain}</dd><dd class="mono" style="color:var(--ink-3)">${S.description}</dd></div>
    <div><dt>Drawn by</dt><dd>${S.wordmark}</dd></div>
    <div><dt>Sheet</dt><dd>${page === "index" ? "A-00" : "A-01.3"}</dd></div>
    <div><dt>Elsewhere</dt><dd><a href="${S.github}">GitHub</a></dd><dd><a href="#">RSS</a></dd></div>
    <div><dt>Notices</dt><dd><a href="#">Privacy</a></dd><dd><a href="#">Terms</a></dd></div>`;

  /* Fit each drawing's viewBox to what was drawn, then measure stroke lengths for the draw-on. */
  window.fitDrawings = function (root = document) {
    for (const svg of root.querySelectorAll("svg.drawing")) {
      const b = svg.getBBox();
      const pad = 14;
      svg.setAttribute("viewBox", `${b.x - pad} ${b.y - pad} ${b.width + pad * 2} ${b.height + pad * 2}`);
      svg.removeAttribute("width");
      for (const el of svg.querySelectorAll("polygon, line, polyline")) {
        el.style.setProperty("--len", Math.ceil(el.getTotalLength()) + 1);
      }
    }
  };

  window.drawOn = function (svg) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    svg.classList.remove("draw-on");
    void svg.getBoundingClientRect();
    svg.classList.add("draw-on");
  };

  /* The rail marker follows the pointer and returns to the current sheet. */
  const marker = document.querySelector(".sheets__marker");
  const links = [...document.querySelectorAll(".sheet-link")];
  const current = links.find((l) => l.getAttribute("aria-current")) ?? links[0];
  const moveTo = (el) => { marker.style.transform = `translateY(${el.parentElement.offsetTop}px)`; };
  moveTo(current);
  for (const l of links) {
    l.addEventListener("pointerenter", () => moveTo(l));
    l.addEventListener("focus", () => moveTo(l));
  }
  document.querySelector(".sheets-wrap").addEventListener("pointerleave", () => moveTo(current));
})();
