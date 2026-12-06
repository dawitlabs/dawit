<script lang="ts">
  /**
   * The only interactive island on the public reading path.
   *
   * Which segment reads as current is decided by CSS from the `data-theme`
   * attribute and the prefers-color-scheme media query, so the prerendered
   * markup is already correct before this component hydrates and stays
   * correct if it never does. This script only handles the click, the
   * pressed state and persisting the choice.
   */
  type Theme = "light" | "dark";

  let theme = $state<Theme | null>(null);

  function resolveTheme(): Theme {
    const attr = document.documentElement.dataset.theme;
    if (attr === "light" || attr === "dark") return attr;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  $effect(() => {
    theme = resolveTheme();

    // Follow the system setting while the reader has made no explicit choice.
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (!document.documentElement.dataset.theme) theme = resolveTheme();
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  });

  /**
   * Points the browser chrome at the theme now showing. The value is read off
   * the document rather than written out again, so it cannot drift from the
   * canvas token, and both tags are set because each one's media query matches
   * the OS setting that the reader has just overridden.
   */
  function paintBrowserChrome(): void {
    const canvas = getComputedStyle(document.documentElement).backgroundColor;
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
      meta.content = canvas;
    }
  }

  /**
   * Marks the glyphs as having just changed hands, for as long as it takes
   * them to say so.
   *
   * The attribute exists because CSS alone cannot tell a state change from a
   * first paint. A rule that starts matching the newly current icon runs its
   * animation the moment it matches, which is the right behaviour on a click
   * and the wrong one on every page load, where it would spin an icon nobody
   * pressed. `data-theme-switching` cannot stand in for it: that one is gone
   * two frames later, which is shorter than the animation it would be timing.
   */
  let iconSettle: ReturnType<typeof setTimeout> | undefined;

  function markIconsChanged(root: HTMLElement): void {
    clearTimeout(iconSettle);
    root.dataset["themeChanged"] = "";

    const clear = () => {
      clearTimeout(iconSettle);
      delete root.dataset["themeChanged"];
    };

    /*
     * Cleared when the animation says it has finished, not when a timer
     * guesses. A timer set to the declared duration is always slightly too
     * short, because the animation cannot start until the style change has
     * been applied, so the attribute goes away mid-turn on a slow frame.
     *
     * The timeout is the backstop for the case where no animation runs at
     * all: under reduced motion, or in a browser that took the View
     * Transition path, nothing will ever fire `animationend`.
     */
    root.addEventListener("animationend", clear, { once: true });
    iconSettle = setTimeout(clear, 1000);
  }

  function apply(next: Theme): void {
    const root = document.documentElement;

    // One change, animated once. Without this the document's own fade and
    // every component's colour transition run the same swap at different
    // speeds, and under a View Transition they run it a second time beneath
    // the cross-fade. Restored two frames later: one for the suppression to
    // apply, one for the new colours to paint.
    root.dataset["themeSwitching"] = "";
    root.dataset.theme = next;
    theme = next;
    paintBrowserChrome();
    markIconsChanged(root);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        delete root.dataset["themeSwitching"];
      });
    });

    try {
      localStorage.setItem("theme", next);
    } catch {
      // A blocked storage API must not break the control for this page view.
    }
  }

  function choose(next: Theme): void {
    if ((theme ?? resolveTheme()) === next) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches;

    // View Transitions cross-fade the whole document, which suits a theme
    // swap far better than transitioning individual properties. Guarded
    // because support is uneven and reduced-motion must win.
    if (!reducedMotion && "startViewTransition" in document) {
      document.startViewTransition(() => apply(next));
      return;
    }
    apply(next);
  }
</script>

<div class="theme-switch" role="group" aria-label="Colour theme">
  <span class="theme-switch__thumb" aria-hidden="true"></span>

  <button
    type="button"
    class="theme-switch__option theme-switch__option--light"
    onclick={() => choose("light")}
    aria-label="Light theme"
    aria-pressed={theme === null ? undefined : theme === "light"}
  >
    <svg
      class="theme-switch__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4.25" />
      <path
        d="M12 2.75v2M12 19.25v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2.75 12h2M19.25 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
      />
    </svg>
  </button>

  <button
    type="button"
    class="theme-switch__option theme-switch__option--dark"
    onclick={() => choose("dark")}
    aria-label="Dark theme"
    aria-pressed={theme === null ? undefined : theme === "dark"}
  >
    <svg
      class="theme-switch__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5a8.5 8.5 0 1 0 10.8 10.8Z" />
    </svg>
  </button>
</div>
