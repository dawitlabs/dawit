<script lang="ts">
  /**
   * The character above the sign-in form. It follows the caret while a reader
   * types their name or address, and raises its hands over its eyes for a
   * secret.
   *
   * Built in the band's own two colours, flat, no outlines: this site has no
   * illustration language, so it borrows the artwork's vocabulary rather than
   * importing a cartoon of a different kind from everything else on the site.
   *
   * Decoration, so aria-hidden. The one thing it reacts to that carries
   * meaning, a password being masked, is already stated by the field itself.
   */
  type Props = { gaze: number; covered: boolean };
  const { gaze, covered }: Props = $props();

  /* Clamped so a long value cannot walk the pupils out of the eye. */
  const look = $derived(Math.max(-1, Math.min(1, gaze)));
  const px = $derived(look * 5);
  const py = $derived(Math.abs(look) * -1.5);
</script>

<div class="watcher" class:watcher--covered={covered} aria-hidden="true">
  <svg viewBox="0 0 240 206" role="presentation" focusable="false">
    <g class="watcher__head">
      <circle cx="63" cy="46" r="21" fill="var(--beacon-surface)" />
      <circle cx="177" cy="46" r="21" fill="var(--beacon-surface)" />
      <circle cx="63" cy="46" r="10" fill="var(--beacon-ink)" opacity="0.14" />
      <circle cx="177" cy="46" r="10" fill="var(--beacon-ink)" opacity="0.14" />

      <rect x="38" y="24" width="164" height="134" rx="56" fill="var(--beacon-surface)" />

      <ellipse cx="120" cy="120" rx="34" ry="24" fill="var(--beacon-ink)" opacity="0.07" />

      <g class="watcher__brow">
        <rect x="80" y="62" width="30" height="7" rx="4" fill="var(--beacon-ink)" opacity="0.5" />
        <rect x="130" y="62" width="30" height="7" rx="4" fill="var(--beacon-ink)" opacity="0.5" />
      </g>

      <g class="watcher__eyes">
        <ellipse cx="96" cy="88" rx="16" ry="17" fill="var(--beacon-on-ink)" />
        <ellipse cx="144" cy="88" rx="16" ry="17" fill="var(--beacon-on-ink)" />
        <g class="watcher__pupils" style={`--watcher-x: ${px}px; --watcher-y: ${py}px`}>
          <circle cx="96" cy="89" r="7.5" fill="var(--beacon-ink)" />
          <circle cx="144" cy="89" r="7.5" fill="var(--beacon-ink)" />
          <circle cx="98.6" cy="85.6" r="2.6" fill="var(--beacon-on-ink)" />
          <circle cx="146.6" cy="85.6" r="2.6" fill="var(--beacon-on-ink)" />
        </g>
      </g>

      <ellipse cx="120" cy="112" rx="8" ry="6" fill="var(--beacon-ink)" />
      <path
        class="watcher__mouth"
        d="M108 126 Q120 136 132 126"
        fill="none"
        stroke="var(--beacon-ink)"
        stroke-width="5"
        stroke-linecap="round"
      />
    </g>

    <!--
      Arm and paw travel together: the arm hangs from the paw, so raising the
      paw to the eye carries the arm up the cheek with it. Each shape is
      painted twice, the second at low ink opacity, because a paw in the
      band's one surface colour is invisible the moment it lands on a face
      painted in that same colour.
    -->
    <g class="watcher__hand watcher__hand--left">
      <rect x="60" y="162" width="24" height="34" rx="12" fill="var(--beacon-surface)" />
      <circle cx="72" cy="168" r="20" fill="var(--beacon-surface)" />
      <rect x="60" y="162" width="24" height="34" rx="12" fill="var(--beacon-ink)" opacity="0.1" />
      <circle cx="72" cy="168" r="20" fill="var(--beacon-ink)" opacity="0.1" />
      <circle cx="61" cy="156" r="5.5" fill="var(--beacon-ink)" opacity="0.2" />
      <circle cx="72" cy="152" r="5.5" fill="var(--beacon-ink)" opacity="0.2" />
      <circle cx="83" cy="156" r="5.5" fill="var(--beacon-ink)" opacity="0.2" />
    </g>

    <g class="watcher__hand watcher__hand--right">
      <rect x="156" y="162" width="24" height="34" rx="12" fill="var(--beacon-surface)" />
      <circle cx="168" cy="168" r="20" fill="var(--beacon-surface)" />
      <rect x="156" y="162" width="24" height="34" rx="12" fill="var(--beacon-ink)" opacity="0.1" />
      <circle cx="168" cy="168" r="20" fill="var(--beacon-ink)" opacity="0.1" />
      <circle cx="157" cy="156" r="5.5" fill="var(--beacon-ink)" opacity="0.2" />
      <circle cx="168" cy="152" r="5.5" fill="var(--beacon-ink)" opacity="0.2" />
      <circle cx="179" cy="156" r="5.5" fill="var(--beacon-ink)" opacity="0.2" />
    </g>

  </svg>
</div>
