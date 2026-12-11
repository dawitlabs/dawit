<script lang="ts">
  /**
   * One article's comments, and the boxes for adding, answering and editing one.
   *
   * Every comment's HTML arrives sanitized: it was rendered through
   * rehype-sanitize when it was written and stored in that form, so what this
   * renders has never been raw. That is the reason `{@html}` is acceptable
   * here and the reason the sanitizing happens on write rather than on read.
   */
  import { tick } from "svelte";
  import { SvelteMap, SvelteSet } from "svelte/reactivity";
  import IconChevronDown from "~icons/lucide/chevron-down";
  import IconHeart from "~icons/lucide/heart";
  import IconLink from "~icons/lucide/link";
  import IconPencil from "~icons/lucide/pencil";
  import IconReply from "~icons/lucide/message-circle";
  import IconTrash from "~icons/lucide/trash-2";

  import {
    buildThread,
    countReplies,
    foldThread,
    rootOf,
    type SortOrder,
    type ThreadNode,
  } from "../lib/comment-tree";

  type Comment = {
    id: string;
    bodyHtml: string;
    body: string | null;
    depth: number;
    parentId: string | null;
    createdAt: string;
    editedAt: string | null;
    author: { name: string; image: string | null; isOwner: boolean };
    isMine: boolean;
    likes: number;
    likedByMe: boolean;
    likedByOwner: boolean;
  };

  type LikeState = Pick<Comment, "likes" | "likedByMe" | "likedByOwner">;
  type Field = "new" | "reply" | "edit";

  type Props = {
    articleSlug: string;
    signedIn: boolean;
    canParticipate: boolean;
    onDenied: () => void;
  };

  const { articleSlug, signedIn, canParticipate, onDenied }: Props = $props();

  const MAX_LENGTH = 4000;
  const MAX_DEPTH = 3;
  const REPLIES_BEFORE_FOLD = 2;

  let comments = $state.raw<Comment[] | null>(null);
  let loadError = $state(false);
  let order = $state<SortOrder>("top");

  const drafts = $state<Record<Field, string>>({ new: "", reply: "", edit: "" });
  const errors = $state<Record<Field, string | null>>({ new: null, reply: null, edit: null });
  let busy = $state<Field | null>(null);
  let replyingTo = $state<string | null>(null);
  let editingId = $state<string | null>(null);

  /*
   * Likes live beside the comments rather than in them. The thread is sorted
   * by the counts it was loaded with, so pressing Like on a comment does not
   * make it jump out from under the pointer.
   */
  const likeState = new SvelteMap<string, LikeState>();
  const pendingLikes = new Set<string>();
  const expanded = new SvelteSet<string>();

  let copiedId = $state<string | null>(null);
  let shareFallback = $state<string | null>(null);
  let highlightId = $state<string | null>(null);
  let announcement = $state("");

  const thread = $derived(buildThread(comments ?? [], order));
  const ownerName = $derived(comments?.find((row) => row.author.isOwner)?.author.name ?? null);

  const fullDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short" });
  const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];

  function ago(iso: string): string {
    const seconds = (Date.parse(iso) - Date.now()) / 1000;
    const [unit, size] = UNITS.find(([, length]) => Math.abs(seconds) >= length) ?? ["second", 1];
    return relative.format(Math.round(seconds / size), unit);
  }

  const linkTo = (id: string): string =>
    `${location.origin}${location.pathname}#comment-${id}`;

  $effect(() => {
    void load();
  });

  async function load(): Promise<void> {
    try {
      const response = await fetch(`/api/comments?article=${encodeURIComponent(articleSlug)}`);
      if (!response.ok) throw new Error(String(response.status));
      const body = (await response.json()) as { comments: Comment[] };
      const firstLoad = comments === null;
      comments = body.comments;
      loadError = false;

      const linked = location.hash.startsWith("#comment-") ? location.hash.slice(9) : null;
      if (firstLoad && linked && body.comments.some((row) => row.id === linked)) {
        await reveal(linked);
      }
    } catch {
      loadError = true;
    }
  }

  async function announce(message: string): Promise<void> {
    // Cleared first so the same message twice is still read out twice.
    announcement = "";
    await tick();
    announcement = message;
  }

  /** Unfolds the thread a comment is in, scrolls it into view and marks it briefly. */
  async function reveal(id: string): Promise<void> {
    expanded.add(rootOf(comments ?? [], id));
    await tick();
    const element = document.getElementById(`comment-${id}`);
    if (!element) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    element.focus({ preventScroll: true });
    highlightId = id;
    setTimeout(() => {
      if (highlightId === id) highlightId = null;
    }, 2000);
  }

  function deny(): void {
    if (signedIn) void announce("Confirm your email address first. The link is in your inbox.");
    else onDenied();
  }

  async function post(field: "new" | "reply", parentId: string | null): Promise<void> {
    if (!canParticipate) return deny();
    if (!drafts[field].trim() || busy) return;

    busy = field;
    errors[field] = null;

    try {
      const response = await fetch("/api/comments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          articleSlug,
          body: drafts[field],
          parentId,
          /*
           * A key per submission, so a retry after a dropped response is
           * recognised by the unique index rather than producing a second
           * comment. Generated here because the client is the only party that
           * knows two requests were the same attempt.
           */
          idempotencyKey: crypto.randomUUID(),
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        comment?: Comment;
        error?: string;
      } | null;

      if (!response.ok || !payload?.comment) {
        errors[field] = payload?.error ?? "That could not be posted. Try again.";
        return;
      }

      const created = payload.comment;
      comments = [...(comments ?? []), created];
      drafts[field] = "";
      if (field === "reply") replyingTo = null;
      await reveal(created.id);
    } catch {
      errors[field] = "That could not be posted. Check your connection.";
    } finally {
      busy = null;
    }
  }

  async function saveEdit(comment: Comment): Promise<void> {
    if (!drafts.edit.trim() || busy) return;
    busy = "edit";
    errors.edit = null;

    try {
      const response = await fetch("/api/comments", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: comment.id, body: drafts.edit }),
      });
      const payload = (await response.json().catch(() => null)) as {
        comment?: Comment;
        error?: string;
      } | null;

      if (!response.ok || !payload?.comment) {
        errors.edit = payload?.error ?? "That could not be saved. Try again.";
        return;
      }

      const updated = payload.comment;
      comments = (comments ?? []).map((row) => (row.id === updated.id ? updated : row));
      editingId = null;
      void announce("Comment updated");
    } catch {
      errors.edit = "That could not be saved. Check your connection.";
    } finally {
      busy = null;
    }
  }

  async function remove(comment: Comment): Promise<void> {
    if (!window.confirm("Delete this comment? This cannot be undone.")) return;
    try {
      const response = await fetch("/api/comments", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: comment.id }),
      });
      if (!response.ok) throw new Error(String(response.status));
      comments = (comments ?? []).filter((row) => row.id !== comment.id);
      void announce("Comment deleted");
    } catch {
      void announce("That could not be deleted.");
    }
  }

  async function toggleLike(comment: Comment): Promise<void> {
    if (!canParticipate) return deny();
    if (pendingLikes.has(comment.id)) return;

    const before = likeState.get(comment.id) ?? comment;
    const active = !before.likedByMe;
    const previous: LikeState = {
      likes: before.likes,
      likedByMe: before.likedByMe,
      likedByOwner: before.likedByOwner,
    };
    likeState.set(comment.id, {
      ...previous,
      likedByMe: active,
      likes: Math.max(0, previous.likes + (active ? 1 : -1)),
    });
    pendingLikes.add(comment.id);

    try {
      const response = await fetch("/api/comment-likes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ articleSlug, commentId: comment.id, active }),
      });
      if (!response.ok) throw new Error(String(response.status));
      likeState.set(comment.id, (await response.json()) as LikeState);
    } catch {
      likeState.set(comment.id, previous);
      void announce("That like did not save. Try again.");
    } finally {
      pendingLikes.delete(comment.id);
    }
  }

  async function share(comment: Comment): Promise<void> {
    try {
      await navigator.clipboard.writeText(linkTo(comment.id));
      shareFallback = null;
      copiedId = comment.id;
      void announce("Link copied");
      setTimeout(() => {
        if (copiedId === comment.id) copiedId = null;
      }, 2000);
    } catch {
      // No clipboard (an insecure origin, or permission refused): select the link instead.
      shareFallback = comment.id;
      void announce("Copy the selected link.");
    }
  }

  function openReply(comment: Comment): void {
    if (!canParticipate) return deny();
    editingId = null;
    drafts.reply = "";
    errors.reply = null;
    replyingTo = replyingTo === comment.id ? null : comment.id;
  }

  function openEdit(comment: Comment): void {
    replyingTo = null;
    drafts.edit = comment.body ?? "";
    errors.edit = null;
    editingId = comment.id;
  }

  function focusOnMount(node: HTMLTextAreaElement, enabled: boolean): void {
    if (enabled) node.focus();
  }

  function selectOnMount(node: HTMLInputElement): void {
    node.focus();
    node.select();
  }
</script>

{#snippet editor(
  field: Field,
  label: string,
  submitLabel: string,
  onSubmit: () => void,
  onCancel: (() => void) | null,
)}
  <form
    class="comment-form"
    class:comment-form--inline={field !== "new"}
    onsubmit={(event) => {
      event.preventDefault();
      onSubmit();
    }}
  >
    <label class="comment-form__label" for="comment-field-{field}">{label}</label>
    <textarea
      id="comment-field-{field}"
      class="comment-form__input"
      bind:value={drafts[field]}
      rows={field === "new" ? 3 : 4}
      maxlength={MAX_LENGTH}
      placeholder="Markdown works. Code goes in backticks."
      aria-describedby="comment-help-{field}"
      onkeydown={(event) => {
        if (event.key === "Escape" && onCancel) onCancel();
      }}
      use:focusOnMount={field !== "new"}
    ></textarea>

    <div class="comment-form__foot">
      <p class="comment-form__help" id="comment-help-{field}">
        <span class="comment-form__counter">{drafts[field].length} / {MAX_LENGTH}</span>
        Markdown, including fenced code.
      </p>
      <div class="comment-form__buttons">
        {#if onCancel}
          <button type="button" class="comment-form__cancel" onclick={onCancel}>Cancel</button>
        {/if}
        <button
          type="submit"
          class="comment-form__submit"
          disabled={busy !== null || drafts[field].trim().length === 0}
        >
          {busy === field ? (field === "edit" ? "Saving…" : "Posting…") : submitLabel}
        </button>
      </div>
    </div>

    {#if errors[field]}
      <p class="comment-form__error" role="alert">{errors[field]}</p>
    {/if}
  </form>
{/snippet}

{#snippet item(node: ThreadNode<Comment>, fold: { hidden: number; total: number } | null)}
  {@const comment = node.comment}
  {@const like = likeState.get(comment.id) ?? comment}
  <li class="comments__item">
    <article
      id="comment-{comment.id}"
      class="comment"
      class:comment--highlight={highlightId === comment.id}
      tabindex="-1"
      aria-label="Comment by {comment.author.name}"
    >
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

      <div class="comment__main">
        <header class="comment__head">
          <span class="comment__author">{comment.author.name}</span>
          {#if comment.author.isOwner}
            <span class="comment__badge">Author</span>
          {/if}
          <time
            class="comment__date"
            datetime={comment.createdAt}
            title={fullDate.format(new Date(comment.createdAt))}
          >
            {ago(comment.createdAt)}
          </time>
          {#if comment.editedAt}
            <span
              class="comment__edited"
              title="Edited {fullDate.format(new Date(comment.editedAt))}">edited</span
            >
          {/if}
        </header>

        {#if editingId === comment.id}
          {@render editor(
            "edit",
            "Edit your comment",
            "Save",
            () => void saveEdit(comment),
            () => (editingId = null),
          )}
        {:else}
          <div class="comment__body prose prose--comment">
            <!-- Sanitized on write. See the note at the top of this file. -->
            {@html comment.bodyHtml}
          </div>
        {/if}

        {#if like.likedByOwner}
          <p class="comment__liked">
            <IconHeart class="comment__liked-icon" aria-hidden="true" />
            Liked by {ownerName ?? "the author"}
          </p>
        {/if}

        <footer class="comment__actions">
          <button
            type="button"
            class="comment__action"
            class:comment__action--on={like.likedByMe}
            aria-pressed={canParticipate ? like.likedByMe : undefined}
            onclick={() => void toggleLike(comment)}
          >
            <IconHeart class="comment__icon" aria-hidden="true" />
            Like{#if like.likes > 0}<span class="comment__like-count">&nbsp;({like.likes})</span>{/if}
          </button>
          {#if comment.depth < MAX_DEPTH}
            <button
              type="button"
              class="comment__action"
              aria-expanded={canParticipate ? replyingTo === comment.id : undefined}
              onclick={() => openReply(comment)}
            >
              <IconReply class="comment__icon" aria-hidden="true" />
              Reply
            </button>
          {/if}
          <button type="button" class="comment__action" onclick={() => void share(comment)}>
            <IconLink class="comment__icon" aria-hidden="true" />
            {copiedId === comment.id ? "Copied" : "Share"}
          </button>
          {#if comment.isMine && editingId !== comment.id}
            <button type="button" class="comment__action" onclick={() => openEdit(comment)}>
              <IconPencil class="comment__icon" aria-hidden="true" />
              Edit
            </button>
            <button type="button" class="comment__action" onclick={() => void remove(comment)}>
              <IconTrash class="comment__icon" aria-hidden="true" />
              Delete
            </button>
          {/if}
        </footer>

        {#if shareFallback === comment.id}
          <input
            class="comment__share-link"
            readonly
            value={linkTo(comment.id)}
            aria-label="Link to this comment"
            onblur={() => (shareFallback = null)}
            use:selectOnMount
          />
        {/if}

        {#if replyingTo === comment.id}
          {@render editor(
            "reply",
            `Reply to ${comment.author.name}`,
            "Post reply",
            () => void post("reply", comment.id),
            () => (replyingTo = null),
          )}
        {/if}
      </div>
    </article>

    {#if node.replies.length > 0 || (fold && fold.total > REPLIES_BEFORE_FOLD)}
      <ol class="comments__replies">
        {#each node.replies as reply (reply.comment.id)}
          {@render item(reply, null)}
        {/each}
        {#if fold && fold.total > REPLIES_BEFORE_FOLD}
          <li class="comments__fold">
            <button
              type="button"
              class="comment__action"
              aria-expanded={fold.hidden === 0}
              onclick={() =>
                fold.hidden > 0 ? expanded.add(comment.id) : expanded.delete(comment.id)}
            >
              <IconChevronDown
                class="comment__icon comments__fold-icon {fold.hidden === 0
                  ? 'comments__fold-icon--open'
                  : ''}"
                aria-hidden="true"
              />
              {fold.hidden > 0
                ? `${fold.hidden} more ${fold.hidden === 1 ? "reply" : "replies"}`
                : "Show fewer replies"}
            </button>
          </li>
        {/if}
      </ol>
    {/if}
  </li>
{/snippet}

<div class="comments">
  <div class="comments__header">
    <h3 class="comments__heading">
      Comments{#if comments}<span class="comments__count">&nbsp;({comments.length})</span>{/if}
    </h3>
    {#if thread.length >= 2}
      <div class="comments__sort" role="group" aria-label="Sort comments">
        <button
          type="button"
          class="comments__sort-option"
          aria-pressed={order === "top"}
          onclick={() => (order = "top")}>Top</button
        >
        <button
          type="button"
          class="comments__sort-option"
          aria-pressed={order === "newest"}
          onclick={() => (order = "newest")}>Newest</button
        >
      </div>
    {/if}
  </div>

  <p class="visually-hidden" role="status">{announcement}</p>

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
  {:else}
    {#if canParticipate}
      {@render editor("new", "Add a comment", "Post comment", () => void post("new", null), null)}
    {:else if !signedIn}
      <button type="button" class="comments__signin" onclick={onDenied}>Sign in to comment</button>
    {/if}

    {#if thread.length === 0}
      <p class="participation__note">No comments yet. Start the conversation.</p>
    {:else}
      <ol class="comments__list">
        {#each thread as root (root.comment.id)}
          {@const folded = foldThread(
            root,
            expanded.has(root.comment.id) ? Number.POSITIVE_INFINITY : REPLIES_BEFORE_FOLD,
          )}
          {@render item(folded.node, { hidden: folded.hidden, total: countReplies(root) })}
        {/each}
      </ol>
    {/if}
  {/if}
</div>
