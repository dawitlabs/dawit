<script lang="ts">
  /**
   * One article's comments, and the box for adding one.
   *
   * Every comment's HTML arrives sanitized: it was rendered through
   * rehype-sanitize when it was written and stored in that form, so what this
   * renders has never been raw. That is the reason `{@html}` is acceptable
   * here and the reason the sanitizing happens on write rather than on read.
   */
  type Comment = {
    id: string;
    bodyHtml: string;
    depth: number;
    parentId: string | null;
    createdAt: string;
    editedAt: string | null;
    /** Null for a removed comment kept so its replies still have a parent. */
    author: { id: string; name: string; image: string | null } | null;
    status: "visible" | "hidden" | "deleted";
    isMine: boolean;
  };

  type Props = {
    articleSlug: string;
    canParticipate: boolean;
    onDenied: () => void;
  };

  const { articleSlug, canParticipate, onDenied }: Props = $props();

  const MAX_LENGTH = 4000;

  let comments = $state<Comment[] | null>(null);
  let locked = $state(false);

  /*
   * The server's count, not `comments.length`. A signed-out reader is sent the
   * size of the thread without its contents, so the array is empty and the
   * heading would say nought while the panel beneath it said three.
   */
  let total = $state(0);
  let canModerate = $state(false);
  let loadError = $state(false);
  let draft = $state("");
  let replyTo = $state<Comment | null>(null);
  let submitting = $state(false);
  let submitError = $state<string | null>(null);

  const remaining = $derived(MAX_LENGTH - draft.length);
  const canSubmit = $derived(draft.trim().length > 0 && !submitting && remaining >= 0);

  const formatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  $effect(() => {
    void load();
  });

  async function load(): Promise<void> {
    try {
      const response = await fetch(`/api/comments?article=${encodeURIComponent(articleSlug)}`);
      if (!response.ok) throw new Error(String(response.status));
      /*
       * Two shapes, because a signed-out reader is sent a count and no bodies.
       * The server decides which: asking for the thread and being given its
       * size is the gate working, not a degraded response to paper over.
       */
      const body = (await response.json()) as
        | { locked: true; total: number }
        | { locked: false; comments: Comment[]; total: number; canModerate?: boolean };

      if (body.locked) {
        locked = true;
        total = body.total;
        comments = [];
      } else {
        locked = false;
        comments = body.comments;
        total = body.total;
        canModerate = body.canModerate ?? false;
      }
      loadError = false;
    } catch {
      loadError = true;
    }
  }

  async function submit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!canParticipate) {
      onDenied();
      return;
    }
    if (!canSubmit) return;

    submitting = true;
    submitError = null;

    /*
     * A key per submission, so a retry after a dropped response is recognised
     * by the unique index rather than producing a second comment. It is
     * generated here because the client is the only party that knows two
     * requests were the same attempt.
     */
    const idempotencyKey = crypto.randomUUID();

    try {
      const response = await fetch("/api/comments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          articleSlug,
          body: draft,
          parentId: replyTo?.id ?? null,
          idempotencyKey,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { comment?: Comment; error?: string }
        | null;

      if (!response.ok) {
        submitError = payload?.error ?? "That could not be posted. Try again.";
        return;
      }

      if (payload?.comment) {
        comments = [...(comments ?? []), payload.comment];
        total += 1;
        draft = "";
        replyTo = null;
      }
    } catch {
      submitError = "That could not be posted. Check your connection.";
    } finally {
      submitting = false;
    }
  }

  async function remove(comment: Comment): Promise<void> {
    try {
      const response = await fetch("/api/comments", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: comment.id }),
      });
      if (!response.ok) throw new Error(String(response.status));
      await load();
    } catch {
      submitError = "That could not be deleted.";
    }
  }

  /*
   * Owner only; the server refuses anyone else with a 404. Reloads rather
   * than patching the list, so tombstones appear and disappear exactly as the
   * server decides.
   */
  async function moderate(comment: Comment, action: "hide" | "restore"): Promise<void> {
    try {
      const response = await fetch("/api/moderation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ commentId: comment.id, action }),
      });
      if (!response.ok) throw new Error(String(response.status));
      await load();
    } catch {
      submitError = action === "hide" ? "That could not be hidden." : "That could not be restored.";
    }
  }
</script>

<div class="comments">
  <h3 class="comments__heading">
    Comments{#if comments}<span class="comments__count">&nbsp;({total})</span>{/if}
  </h3>

  {#if loadError}
    <p class="participation__note">
      Comments could not be loaded.
      <button type="button" class="participation__retry" onclick={() => void load()}>
        Try again
      </button>
    </p>
  {:else if comments === null}
    <div class="comments__loading" aria-busy="true">
      <span class="visually-hidden">Loading comments</span>
      {#each [0, 1] as row (row)}
        <span class="comments__skeleton" aria-hidden="true"></span>
      {/each}
    </div>
  {:else if locked}
    <div class="comments__locked">
      <p class="comments__locked-count">
        {total === 0
          ? "No comments yet."
          : total === 1
            ? "1 comment"
            : `${total} comments`}
      </p>
      <p class="comments__locked-note">
        {total === 0
          ? "Sign in to start the conversation."
          : "Sign in to read the conversation and add to it."}
      </p>
      <button type="button" class="comments__locked-action" onclick={onDenied}>
        Sign in to read
      </button>
    </div>
  {:else if comments.length === 0}
    <p class="participation__note">
      No comments yet. {canParticipate ? "Yours would be the first." : ""}
    </p>
  {:else}
    <ol class="comments__list">
      {#each comments as comment (comment.id)}
        <li class="comments__item" style="--comment-depth: {comment.depth}">
          {#if comment.author === null}
            <p class="comment comment--removed">This comment was removed.</p>
          {:else}
            {@const author = comment.author}
            <article class="comment" class:comment--hidden={comment.status === "hidden"}>
              <header class="comment__head">
                {#if author.image}
                  <img
                    class="comment__avatar"
                    src={author.image}
                    alt=""
                    width="32"
                    height="32"
                    loading="lazy"
                    referrerpolicy="no-referrer"
                  />
                {:else}
                  <span class="comment__avatar comment__avatar--letter" aria-hidden="true">
                    {author.name.slice(0, 1).toUpperCase()}
                  </span>
                {/if}
                <span class="comment__author">{author.name}</span>
                <time class="comment__date" datetime={comment.createdAt}>
                  {formatter.format(new Date(comment.createdAt))}
                </time>
                {#if comment.editedAt}
                  <span class="comment__edited">edited</span>
                {/if}
                {#if comment.status === "hidden"}
                  <span class="comment__edited">hidden from readers</span>
                {/if}
              </header>

              <div class="comment__body prose prose--comment">
                <!-- Sanitized on write. See the note at the top of this file. -->
                {@html comment.bodyHtml}
              </div>

              <footer class="comment__actions">
                {#if canParticipate && comment.status === "visible" && comment.depth < 3}
                  <button
                    type="button"
                    class="comment__action"
                    onclick={() => (replyTo = replyTo?.id === comment.id ? null : comment)}
                    aria-expanded={replyTo?.id === comment.id}
                  >
                    {replyTo?.id === comment.id ? "Cancel reply" : "Reply"}
                  </button>
                {/if}
                {#if comment.isMine && comment.status === "visible"}
                  <button type="button" class="comment__action" onclick={() => void remove(comment)}>
                    Delete
                  </button>
                {/if}
                {#if canModerate && comment.status === "visible"}
                  <button
                    type="button"
                    class="comment__action"
                    onclick={() => void moderate(comment, "hide")}
                  >
                    Hide
                  </button>
                {:else if canModerate && comment.status === "hidden"}
                  <button
                    type="button"
                    class="comment__action"
                    onclick={() => void moderate(comment, "restore")}
                  >
                    Restore
                  </button>
                {/if}
              </footer>
            </article>
          {/if}
        </li>
      {/each}
    </ol>
  {/if}

  {#if canParticipate}
    <form class="comment-form" onsubmit={submit}>
      {#if replyTo}
        <p class="comment-form__replying">
          Replying to {replyTo.author?.name ?? "a comment"}
          <button type="button" class="participation__retry" onclick={() => (replyTo = null)}>
            Cancel
          </button>
        </p>
      {/if}

      <label class="comment-form__label" for="comment-body">
        {replyTo ? "Your reply" : "Add a comment"}
      </label>
      <textarea
        id="comment-body"
        class="comment-form__input"
        bind:value={draft}
        rows="4"
        maxlength={MAX_LENGTH}
        placeholder="Markdown works. Code goes in backticks."
        aria-describedby="comment-help"
      ></textarea>

      <div class="comment-form__foot">
        <p class="comment-form__help" id="comment-help">
          Markdown, including fenced code. Links get <code>nofollow</code>.
        </p>
        <button type="submit" class="comment-form__submit" disabled={!canSubmit}>
          {submitting ? "Posting…" : replyTo ? "Post reply" : "Post comment"}
        </button>
      </div>

      {#if submitError}
        <p class="comment-form__error" role="alert">{submitError}</p>
      {/if}
    </form>
  {/if}
</div>
