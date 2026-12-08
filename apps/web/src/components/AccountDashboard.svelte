<script lang="ts">
  /**
   * The signed-in account page.
   *
   * Rendered with no client directive: every control here is a form that
   * posts, so the page works with JavaScript off and costs none. It is a
   * component rather than markup in the Astro page so it can draw from the
   * icon library, which compiles for Svelte.
   */
  import SavedIcon from "~icons/lucide/bookmark";
  import ReadIcon from "~icons/lucide/check-check";
  import BellIcon from "~icons/lucide/bell";
  import SignOutIcon from "~icons/lucide/log-out";
  import VerifiedIcon from "~icons/lucide/badge-check";
  import DeleteIcon from "~icons/lucide/trash-2";

  type Entry = { slug: string; title: string; at: string; label: string };

  type Props = {
    name: string;
    email: string;
    emailVerified: boolean;
    saved: readonly Entry[];
    read: readonly Entry[];
    notifyOnReply: boolean;
    /** False when mail is not configured: no control is offered that cannot work. */
    hasMail: boolean;
    /** Typed phrase the deletion form requires. */
    deleteConfirmation: string;
    /** Set after a refused deletion, from the query string the server redirected with. */
    deleteNotice: "confirm" | "reauth" | "later" | "failed" | null;
  };

  const {
    name,
    email,
    emailVerified,
    saved,
    read,
    notifyOnReply,
    hasMail,
    deleteConfirmation,
    deleteNotice,
  }: Props = $props();

  const deleteMessages = $derived({
    confirm: `Type "${deleteConfirmation}" exactly to confirm.`,
    reauth: "For your safety, deleting needs a recent sign-in. Sign out, sign in again, then come back here.",
    later: "Too many attempts. Try again in an hour.",
    failed: "Nothing was deleted: something went wrong on our side. Try again.",
  });

  const initial = $derived(name.slice(0, 1).toUpperCase());
</script>

<div class="account account--wide">
  <header class="profile">
    <span class="profile__avatar" aria-hidden="true">{initial}</span>
    <div class="profile__identity">
      <h1 class="profile__name">{name}</h1>
      <p class="profile__email">
        <span class="profile__address">{email}</span>
        {#if emailVerified}
          <span class="profile__badge">
            <span aria-hidden="true"><VerifiedIcon /></span>
            Confirmed
          </span>
        {:else}
          <span class="profile__badge profile__badge--warn">Not confirmed</span>
        {/if}
      </p>
    </div>
  </header>

  <dl class="tally">
    <div class="tally__cell">
      <dt class="tally__label">Saved</dt>
      <dd class="tally__value">{saved.length}</dd>
    </div>
    <div class="tally__cell">
      <dt class="tally__label">Read</dt>
      <dd class="tally__value">{read.length}</dd>
    </div>
  </dl>

  <section class="panel" id="saved" aria-labelledby="saved-heading">
    <h2 class="panel__title" id="saved-heading">
      <span class="panel__icon" aria-hidden="true"><SavedIcon /></span>
      Saved
    </h2>

    {#if saved.length === 0}
      <p class="panel__empty">
        Nothing saved yet. Use <strong>Save for later</strong> at the foot of an article.
      </p>
    {:else}
      <ul class="panel__list">
        {#each saved as entry (entry.slug)}
          <li class="panel__item">
            <a class="panel__link" href={`/writing/${entry.slug}/`}>{entry.title}</a>
            <form method="post" action="/api/library" class="panel__form">
              <input type="hidden" name="action" value="save" />
              <input type="hidden" name="article" value={entry.slug} />
              <input type="hidden" name="saved" value="false" />
              <button type="submit" class="panel__action">Remove</button>
            </form>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section class="panel" aria-labelledby="read-heading">
    <h2 class="panel__title" id="read-heading">
      <span class="panel__icon" aria-hidden="true"><ReadIcon /></span>
      Read
    </h2>

    {#if read.length === 0}
      <p class="panel__empty">
        Nothing finished yet. An article is marked read when you reach the end of it.
      </p>
    {:else}
      <ul class="panel__list">
        {#each read as entry (entry.slug)}
          <li class="panel__item">
            <a class="panel__link" href={`/writing/${entry.slug}/`}>{entry.title}</a>
            <time class="panel__meta" datetime={entry.at}>{entry.label}</time>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  {#if hasMail}
    <section class="panel" id="notifications" aria-labelledby="notifications-heading">
      <h2 class="panel__title" id="notifications-heading">
        <span class="panel__icon" aria-hidden="true"><BellIcon /></span>
        Email
      </h2>

      <form method="post" action="/api/preferences" class="panel__pref">
        <label class="panel__switch">
          <input type="checkbox" name="notifyOnReply" checked={notifyOnReply} />
          <span>Email me when somebody replies to my comment</span>
        </label>
        <button type="submit" class="panel__action panel__action--primary">Save setting</button>
      </form>
    </section>
  {/if}

  <section class="panel panel--danger" id="delete" aria-labelledby="delete-heading">
    <h2 class="panel__title" id="delete-heading">
      <span class="panel__icon" aria-hidden="true"><DeleteIcon /></span>
      Delete account
    </h2>
    <p class="panel__empty">
      Removes your account, sign-ins, saved articles, reading history and reactions. Your comments
      are removed too; replies other people wrote stay, under a note that the comment was removed.
      This cannot be undone.
    </p>

    {#if deleteNotice}
      <p class="participation__note participation__note--warn" role="alert">
        {deleteMessages[deleteNotice]}
      </p>
    {/if}

    <form method="post" action="/api/account/delete" class="panel__pref">
      <label class="comment-form__label" for="delete-confirm">
        Type <strong>{deleteConfirmation}</strong> to confirm
      </label>
      <input
        id="delete-confirm"
        class="account__input"
        name="confirm"
        type="text"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        required
      />
      <button type="submit" class="signout signout--danger">Delete my account</button>
    </form>
  </section>

  <form method="post" action="/api/auth/sign-out" class="account__signout">
    <button type="submit" class="signout">
      <span aria-hidden="true"><SignOutIcon /></span>
      Sign out
    </button>
  </form>
</div>
