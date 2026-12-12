/**
 * Transient messages, in the reference's shape.
 *
 * The group is created on first use rather than shipped in every document,
 * so a page that never toasts carries no markup for it. Each toast removes
 * itself when its own animations finish, which means the duration lives in
 * CSS and this file never guesses it with a timer.
 */

let group: HTMLElement | null = null;

function toastGroup(): HTMLElement {
  /* The client router replaces <body>, taking a group made on an earlier page with it. */
  if (group?.isConnected) return group;
  const created = document.createElement("section");
  created.className = "gui-toast-group";
  /*
   * The region is polite and the toast itself carries no role: announcing
   * the container means a screen reader reads each message once, as it
   * arrives, instead of re-reading the whole stack on every change.
   */
  created.setAttribute("aria-live", "polite");
  document.body.append(created);
  group = created;
  return created;
}

export function toast(message: string): void {
  const node = document.createElement("output");
  node.className = "gui-toast";
  node.textContent = message;

  const target = toastGroup();
  target.append(node);

  const animations = node.getAnimations();
  if (animations.length === 0) {
    /* No animations means reduced motion or an unsupported engine. */
    setTimeout(() => node.remove(), 3000);
    return;
  }

  Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
    node.remove();
    if (target.childElementCount === 0) {
      target.remove();
      group = null;
    }
  });
}
