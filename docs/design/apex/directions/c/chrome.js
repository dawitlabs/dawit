(function () {
  const S = window.SITE;
  const page = document.body.dataset.page;
  const path = page === "writing" ? `<b>writing</b> / E-003` : `<b>index</b>`;
  document.querySelector(".status").innerHTML = `
    <div class="frame">
      <div class="status__path"><span class="live" aria-hidden="true"></span><a href="home.html">${S.domain}</a> / ${path}</div>
      <div class="status__mid">${window.ARTICLES.length} experiments · last recorded 5 Dec 2026</div>
      <div class="status__tools">
        <button class="palette-trigger" type="button"><span>Search, jump, run</span><kbd>⌘K</kbd></button>
        <button type="button" onclick="toggleTheme()" aria-label="Switch theme">${icon("sun", 16)}</button>
        <a href="#">${icon("circle-user", 16)} Sign in</a>
      </div>
      <button class="status__theme" type="button" onclick="toggleTheme()" aria-label="Switch theme" style="background:none;border:0;color:var(--ink);min-height:2.75rem;min-width:2.75rem;align-items:center;justify-content:center">${icon("sun", 18)}</button>
    </div>`;
  document.querySelector(".foot").innerHTML = `
    <span>${S.domain} · written and built by ${S.wordmark} · 2026</span>
    <nav aria-label="Footer"><a href="#">privacy</a><a href="#">terms</a><a href="#">rss</a><a href="${S.github}">github</a></nav>`;
  document.querySelector(".tabs").innerHTML = `
    <a href="home.html" ${page === "home" ? 'aria-current="page"' : ""}>${icon("house", 19)}index</a>
    <a href="article.html" ${page === "writing" ? 'aria-current="page"' : ""}>${icon("book-open", 19)}writing</a>
    <button type="button" class="search">${icon("command", 19)}search</button>
    <a href="home.html#notes">${icon("user", 19)}about</a>
    <a href="#">${icon("circle-user", 19)}sign in</a>`;
})();
