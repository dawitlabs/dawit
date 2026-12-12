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

  import type { SessionUser } from "../lib/auth-client";
  import {
    buildThread,
    countReplies,
    foldThread,
    rootOf,
    type SortOrder,
    type ThreadNode,
  } from "../lib/comment-tree";
  import GlassMount from "./comments/GlassMount.svelte";
  import { Composer, SortTabs } from "./comments/glass";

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

  type Props = {
    articleSlug: string;
    user: SessionUser | null;
    /** False until it is known whether anyone is signed in, so neither box flashes. */
    isSessionKnown: boolean;
    canParticipate: boolean;
    onDenied: () => void;
    onSignOut: () => void;
  };

  const { articleSlug, user, isSessionKnown, canParticipate, onDenied, onSignOut }: Props =
    $props();

  const MAX_DEPTH = 3;
  const REPLIES_BEFORE_FOLD = 2;

  let comments = $state.raw<Comment[] | null>(null);
  let loadError = $state(false);
  let order = $state<SortOrder>("top");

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
    if (user) void announce("Confirm your email address first. The link is in your inbox.");
    else onDenied();
  }

  /** Sends a comment. Throws with a message for the reader when it is not accepted. */
  async function send(method: "POST" | "PATCH", body: object, failure: string): Promise<Comment> {
    const response = await fetch("/api/comments", {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (!response) throw new Error(`${failure} Check your connection.`);

    const payload = (await response.json().catch(() => null)) as {
      comment?: Comment;
      error?: string;
    } | null;
    if (!response.ok || !payload?.comment) {
      throw new Error(payload?.error ?? `${failure} Try again.`);
    }
    return payload.comment;
  }

  async function post(body: string, parentId: string | null): Promise<void> {
    const created = await send(
      "POST",
      {
        articleSlug,
        body,
        parentId,
        /*
         * A key per submission, so a retry after a dropped response is
         * recognised by the unique index rather than producing a second
         * comment. Generated here because the client is the only party that
         * knows two requests were the same attempt.
         */
        idempotencyKey: crypto.randomUUID(),
      },
      "That could not be posted.",
    );
    comments = [...(comments ?? []), created];
    replyingTo = null;
    await reveal(created.id);
  }

  async function saveEdit(comment: Comment, body: string): Promise<void> {
    const updated = await send("PATCH", { id: comment.id, body }, "That could not be saved.");
    comments = (comments ?? []).map((row) => (row.id === updated.id ? updated : row));
    editingId = null;
    void announce("Comment updated");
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
    replyingTo = replyingTo === comment.id ? null : comment.id;
  }

  function openEdit(comment: Comment): void {
    replyingTo = null;
    editingId = comment.id;
  }

  function selectOnMount(node: HTMLInputElement): void {
    node.focus();
    node.select();
  }
</script>

{#snippet avatar(name: string, image: string | null)}
  {#if image}
    <img class="comment__avatar" src={image} alt="" width="36" height="36" loading="lazy" />
  {:else}
    <span class="comment__avatar comment__avatar--letter" aria-hidden="true">
      {name.slice(0, 1).toUpperCase()}
    </span>
  {/if}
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
      {@render avatar(comment.author.name, comment.author.image)}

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
          <GlassMount
            component={Composer}
            props={{
              label: "Edit your comment",
              placeholder: "Your comment",
              submitLabel: "Save",
              pendingLabel: "Saving",
              initial: comment.body ?? "",
              onSubmit: (body: string) => saveEdit(comment, body),
              onCancel: () => (editingId = null),
            }}
          />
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
            <span class="comment__action-label">{copiedId === comment.id ? "Copied" : "Share"}</span>
          </button>
          {#if comment.isMine && editingId !== comment.id}
            <button type="button" class="comment__action" onclick={() => openEdit(comment)}>
              <IconPencil class="comment__icon" aria-hidden="true" />
              <span class="comment__action-label">Edit</span>
            </button>
            <button type="button" class="comment__action" onclick={() => void remove(comment)}>
              <IconTrash class="comment__icon" aria-hidden="true" />
              <span class="comment__action-label">Delete</span>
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
          <GlassMount
            component={Composer}
            props={{
              label: `Reply to ${comment.author.name}`,
              placeholder: `Reply to ${comment.author.name}`,
              submitLabel: "Reply",
              pendingLabel: "Posting",
              onSubmit: (body: string) => post(body, comment.id),
              onCancel: () => (replyingTo = null),
            }}
          />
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

<div class="comments" id="comments">
  <div class="comments__header">
    <h2 class="comments__heading">
      Comments{#if comments}<span class="comments__count">&nbsp;{comments.length}</span>{/if}
    </h2>
    {#if thread.length >= 2}
      <GlassMount
        component={SortTabs}
        props={{ order, onOrder: (next: SortOrder) => (order = next) }}
      />
    {/if}
  </div>

  <p class="visually-hidden" role="status">{announcement}</p>

  {#if canParticipate && user}
    <div class="comments__compose">
      {@render avatar(user.name, user.image)}
      <GlassMount
        component={Composer}
        props={{
          label: "Add a comment",
          placeholder: "Add to the conversation",
          submitLabel: "Post",
          pendingLabel: "Posting",
          isCollapsible: true,
          account: { name: user.name, onSignOut },
          onSubmit: (body: string) => post(body, null),
        }}
      />
    </div>
  {:else if !isSessionKnown}
    <span class="Skeleton Skeleton--box"></span>
  {:else if !user}
    <button type="button" class="comments__signin" onclick={onDenied}>Sign in to comment</button>
  {/if}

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
      {#each [0, 1, 2] as row (row)}
        <div class="comments__placeholder" aria-hidden="true">
          <span class="Skeleton Skeleton--face"></span>
          <span class="Skeleton Skeleton--name"></span>
          <span class="Skeleton Skeleton--text"></span>
        </div>
      {/each}
    </div>
  {:else}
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
