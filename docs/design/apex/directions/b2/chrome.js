(function () {
  const S = window.SITE;
  const page = document.body.dataset.page;
  document.body.insertAdjacentHTML("afterbegin", `<a class="skip" href="#main">Skip to content</a>`);
  document.querySelector(".masthead").innerHTML = `
    <div class="masthead__row">
      <a class="nameplate" href="home.html"><b>${S.wordmark}</b><span>Engineering notes</span></a>
      <button class="searchbox" type="button"><span>${icon("search", 17)} Search the writing</span><kbd>⌘K</kbd></button>
      <nav class="nav" aria-label="Main">
        <a href="article.html" ${page === "writing" ? 'aria-current="page"' : ""}>Writing</a>
        <a href="home.html#letter">About</a>
        <button type="button" onclick="toggleTheme()" aria-label="Switch theme">${icon("moon", 17)}</button>
        <a href="#">${icon("circle-user", 17)} Sign in</a>
      </nav>
      <button class="theme-mobile" type="button" onclick="toggleTheme()" aria-label="Switch theme">${icon("moon", 20)}</button>
    </div>
    <div class="rules" aria-hidden="true"></div>`;
  document.querySelector(".foot").innerHTML = `
    <span>© 2026 ${S.domain}. Written and built by ${S.wordmark}.</span>
    <nav aria-label="Footer"><a href="#">Privacy</a><a href="#">Terms</a><a href="#">RSS</a><a href="${S.github}">GitHub</a></nav>`;
  document.querySelector(".tabs").innerHTML = `
    <a href="home.html" ${page === "home" ? 'aria-current="page"' : ""}>${icon("house", 20)}Home</a>
    <a href="article.html" ${page === "writing" ? 'aria-current="page"' : ""}>${icon("book-open", 20)}Writing</a>
    <button type="button">${icon("search", 20)}Search</button>
    <a href="home.html#letter">${icon("user", 20)}About</a>
    <a href="#">${icon("circle-user", 20)}Sign in</a>`;
})();
