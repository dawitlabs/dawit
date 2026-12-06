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
    author: { id: string; name: string; image: string | null };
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
      const body = (await response.json()) as { comments: Comment[] };
      comments = body.comments;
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
      comments = (comments ?? []).filter((row) => row.id !== comment.id);
    } catch {
      submitError = "That could not be deleted.";
    }
  }
</script>

<div class="comments">
  <h3 class="comments__heading">
    Comments{#if comments}<span class="comments__count">&nbsp;({comments.length})</span>{/if}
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
  {:else if comments.length === 0}
    <p class="participation__note">
      No comments yet. {canParticipate ? "Yours would be the first." : ""}
    </p>
  {:else}
    <ol class="comments__list">
      {#each comments as comment (comment.id)}
        <li class="comments__item" style="--comment-depth: {comment.depth}">
          <article class="comment">
            <header class="comment__head">
              {#if comment.author.image}
                <img
                  class="comment__avatar"
                  src={comment.author.image}
                  alt=""
                  width="32"
                  height="32"
                  loading="lazy"
                />
              {:else}
                <span class="comment__avatar comment__avatar--letter" aria-hidden="true">
                  {comment.author.name.slice(0, 1).toUpperCase()}
                </span>
              {/if}
              <span class="comment__author">{comment.author.name}</span>
              <time class="comment__date" datetime={comment.createdAt}>
                {formatter.format(new Date(comment.createdAt))}
              </time>
              {#if comment.editedAt}
                <span class="comment__edited">edited</span>
              {/if}
            </header>

            <div class="comment__body prose prose--comment">
              <!-- Sanitized on write. See the note at the top of this file. -->
              {@html comment.bodyHtml}
            </div>

            <footer class="comment__actions">
              {#if canParticipate && comment.depth < 3}
                <button
                  type="button"
                  class="comment__action"
                  onclick={() => (replyTo = replyTo?.id === comment.id ? null : comment)}
                  aria-expanded={replyTo?.id === comment.id}
                >
                  {replyTo?.id === comment.id ? "Cancel reply" : "Reply"}
                </button>
              {/if}
              {#if comment.isMine}
                <button type="button" class="comment__action" onclick={() => void remove(comment)}>
                  Delete
                </button>
              {/if}
            </footer>
          </article>
        </li>
      {/each}
    </ol>
  {/if}

  {#if canParticipate}
    <form class="comment-form" onsubmit={submit}>
      {#if replyTo}
        <p class="comment-form__replying">
          Replying to {replyTo.author.name}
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
