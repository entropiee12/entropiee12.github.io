import './style.css';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('App root #app was not found.');
}

app.innerHTML = `
  <div class="page-shell" id="top">
    <header class="topbar">
      <a class="wordmark" href="#top" aria-label="Everett Kamulda home">EK<span>®</span></a>
      <nav aria-label="Main navigation">
        <a href="#visuals">Visuals</a>
        <a href="#listening">Listening</a>
        <a href="#about">About</a>
      </nav>
      <span class="top-note"><span class="status-dot"></span> STILL FIGURING IT OUT</span>
    </header>

    <main>
      <section class="hero" aria-labelledby="hero-title">
        <div class="hero-copy">
          <p class="eyebrow"><span class="status-dot"></span> PORTLAND, OR · MAKING THINGS</p>
          <h1 id="hero-title">Curious by<br />default<span class="period">.</span></h1>
          <p class="intro">A personal space for software, visual ideas, and whatever I’m listening to on repeat.</p>
          <a class="text-link" href="#visuals">Take a look <span>↓</span></a>
        </div>
        <div class="landscape" role="img" aria-label="A dreamlike green hillside beneath a deep blue sky, with a dimensional silver star above a winding river">
          <div class="scene-windowbar"><span class="window-controls"><i></i><i></i><i></i></span><span>bliss.scene — render preview</span><span>▱</span></div>
          <div class="scene-label scene-label-top">FIG. 01 &nbsp; / &nbsp; A PLACE IN MY HEAD</div>
          <div class="sun-haze"></div>
          <div class="cloud cloud-a"></div><div class="cloud cloud-b"></div>
          <div class="hill hill-back"></div><div class="hill hill-middle"></div><div class="hill hill-front"></div>
          <svg class="river" viewBox="0 0 800 520" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="river-fill" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#b7e1e9"/><stop offset=".22" stop-color="#4e9ebc"/><stop offset="1" stop-color="#145477"/></linearGradient></defs>
            <path d="M492 262 C465 282 455 303 423 318 C381 338 355 337 321 365 C287 394 291 419 255 443 C218 469 167 468 131 520 L352 520 C351 487 392 469 424 448 C462 422 457 396 485 373 C516 346 551 346 581 323 C609 302 619 281 637 262Z" fill="url(#river-fill)"/>
            <path d="M493 269 C465 291 455 312 422 329 C384 348 361 352 329 378" fill="none" stroke="#e4fbff" stroke-opacity=".62" stroke-width="3"/>
          </svg>
          <div class="star-orbit"><div class="star-shadow"></div><div class="star-3d" aria-hidden="true"><svg viewBox="0 0 120 120" role="presentation"><defs><linearGradient id="star-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffef4"/><stop offset=".42" stop-color="#e5e8df"/><stop offset=".72" stop-color="#b8c2c3"/><stop offset="1" stop-color="#f9f9ed"/></linearGradient></defs><polygon class="star-side star-side-1" points="60,7 73,42 110,43 81,66 91,103 60,82 29,103 39,66 10,43 47,42"/><polygon class="star-side star-side-2" points="60,7 73,42 110,43 81,66 91,103 60,82 29,103 39,66 10,43 47,42"/><polygon class="star-face" points="60,7 73,42 110,43 81,66 91,103 60,82 29,103 39,66 10,43 47,42"/></svg></div></div>
          <div class="scene-grid"></div>
          <div class="scene-label scene-label-bottom"><span>KEEP LOOKING UP</span><span>45°31'12.0"N</span></div>
          <span class="scene-index">01 — 01</span>
        </div>
        <div class="hero-foot"><span>INDEPENDENT BUILDER &amp; DESIGNER</span><span>SCROLL TO WANDER&nbsp; ↓</span></div>
      </section>

      <section class="visual-section section-wrap" id="visuals">
        <div class="visual-header"><div><p class="eyebrow">01 / VISUAL NOTES</p><h2>Made to<br /><em>be seen.</em></h2></div><p>Interface sketches, visual experiments, and little details that probably got more attention than they needed. (They did.)</p></div>
        <div class="visual-grid">
          <article class="visual-card visual-card-large"><div class="art-poster"><div class="poster-type">SIGNAL<br />IN THE<br />STATIC</div><div class="poster-orb"></div><span class="poster-caption">FORM STUDY · 001</span><span class="poster-coordinate">E / 26</span></div><div class="visual-caption"><span>01 — SIGNAL STUDY</span><span>TYPE / 3D / COLOR</span></div></article>
          <article class="visual-card visual-card-small"><div class="art-window"><div class="window-top"><span></span><span></span><span></span><i>untitled.window</i></div><div class="window-content"><div class="window-sun"></div><div class="window-hill"></div><div class="window-star">✦</div><p>made of<br />somewhere else</p></div><span class="window-index">02</span></div><div class="visual-caption"><span>02 — SOMEWHERE ELSE</span><span>UI / PLAY</span></div></article>
        </div>
      </section>

      <section class="listening section-wrap" id="listening">
        <div class="listening-copy"><p class="eyebrow">02 / ON REPEAT LATELY</p><h2>Soundtrack<br />for the <em>in-between.</em></h2><p>A small window into what’s been in rotation. Swap this out whenever the current obsession changes, as it inevitably will.</p></div>
        <a class="album-card" href="https://music.youtube.com/browse/MPREb_PJmZSyRDlhg" target="_blank" rel="noreferrer" aria-label="Open the featured album on YouTube Music">
          <div class="album-art"><div class="album-art-glow"></div><span class="album-art-mark">✳</span><span class="album-art-note">SIDE A<br />NOW PLAYING</span></div>
          <div class="album-info"><span class="album-kicker">CURRENT ALBUM</span><strong>In rotation</strong><span>Open in YouTube Music <b>↗</b></span></div>
          <span class="album-play" aria-hidden="true">↗</span>
        </a>
      </section>

      <section class="about section-wrap" id="about"><p class="eyebrow">03 / A LITTLE ABOUT ME</p><div><h2>Still making<br /><em>room for ideas.</em></h2><p>I’m Everett. I’m interested in how software works, how interfaces feel, and how a good visual or a good song can stick with you.</p></div></section>
    </main>
    <footer class="footer"><a class="wordmark" href="#top">EK<span>®</span></a><span>MADE SLOWLY, IN PORTLAND · © 2026</span><a href="#top">BACK TO TOP ↑</a></footer>
  </div>
`;

const revealTargets = app.querySelectorAll<HTMLElement>(
  '.visual-card, .visual-header, .listening-copy, .album-card, .about',
);

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -32px 0px' });

  revealTargets.forEach((element) => {
    element.classList.add('reveal');
    observer.observe(element);
  });
} else {
  revealTargets.forEach((element) => element.classList.add('is-visible'));
}
