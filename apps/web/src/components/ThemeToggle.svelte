<script lang="ts">
  /**
   * The only interactive island on the public reading path.
   *
   * Which icon shows is decided by CSS from the `data-theme` attribute and the
   * prefers-color-scheme media query, so the prerendered markup is already
   * correct before this component hydrates and stays correct if it never does.
   * This script only handles the click and persists the choice.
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

  function apply(next: Theme): void {
    document.documentElement.dataset.theme = next;
    theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // A blocked storage API must not break the toggle for this page view.
    }
  }

  function toggle(): void {
    const next: Theme = (theme ?? resolveTheme()) === "dark" ? "light" : "dark";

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

<button
  type="button"
  class="icon-button theme-toggle"
  onclick={toggle}
  aria-label="Toggle colour theme"
  aria-pressed={theme === null ? undefined : theme === "dark"}
>
  <svg
    class="theme-toggle__icon theme-toggle__icon--sun"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="4.25" />
    <path
      d="M12 2.75v2M12 19.25v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2.75 12h2M19.25 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
    />
  </svg>

  <svg
    class="theme-toggle__icon theme-toggle__icon--moon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5a8.5 8.5 0 1 0 10.8 10.8Z" />
  </svg>
</button>
