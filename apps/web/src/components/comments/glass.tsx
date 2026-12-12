import { useId, useRef, useState } from "react";
import bookmarkSvg from "~icons/lucide/bookmark?raw";
import heartSvg from "~icons/lucide/heart?raw";
import lightbulbSvg from "~icons/lucide/lightbulb?raw";
import thumbsDownSvg from "~icons/lucide/thumbs-down?raw";

import type { SortOrder } from "../../lib/comment-tree";
import { GlassActionButton } from "../liquid-glass/glass-action-button";
import { GlassButton } from "../liquid-glass/glass-button";
import { GlassButtonGroup, GlassButtonGroupItem } from "../liquid-glass/glass-button-group";
import { GlassCard } from "../liquid-glass/glass-card";
import { GlassTabs } from "../liquid-glass/glass-tabs";

/** The glass parts of the comment section. Each is drawn from props; `GlassMount` holds it in Svelte. */

const Icon = ({ svg }: { svg: string }) => (
  <span className="GlassIcon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
);

export type ReactionKind = "like" | "useful" | "disagree";

const REACTIONS: { kind: ReactionKind; label: string; icon: string }[] = [
  { kind: "like", label: "Useful to me", icon: heartSvg },
  { kind: "useful", label: "Taught me something", icon: lightbulbSvg },
  { kind: "disagree", label: "I disagree", icon: thumbsDownSvg },
];

export type ReactionBarProps = {
  counts: Record<ReactionKind, number>;
  mine: ReactionKind[];
  onToggle: (kind: ReactionKind) => void;
};

export function ReactionBar({ counts, mine, onToggle }: ReactionBarProps) {
  return (
    <GlassButtonGroup material="clear" size="md" aria-label="Reactions">
      {REACTIONS.map(({ kind, label, icon }) => (
        <GlassButtonGroupItem
          key={kind}
          className="reactions__button"
          aria-pressed={mine.includes(kind)}
          aria-label={`${label}, ${counts[kind]}`}
          title={label}
          onClick={() => onToggle(kind)}
        >
          <Icon svg={icon} />
          <span className="reactions__label">{label}</span>
          <span className="reactions__count">{counts[kind]}</span>
        </GlassButtonGroupItem>
      ))}
    </GlassButtonGroup>
  );
}

export type SaveButtonProps = {
  isSaved: boolean;
  isPending: boolean;
  isSignedIn: boolean;
  onToggle: () => void;
};

export function SaveButton({ isSaved, isPending, isSignedIn, onToggle }: SaveButtonProps) {
  return (
    <GlassButton
      className="SaveButton"
      size="md"
      icon={<Icon svg={bookmarkSvg} />}
      iconPosition="start"
      aria-pressed={isSignedIn ? isSaved : undefined}
      disabled={isPending}
      onClick={onToggle}
    >
      {isSaved ? "Saved" : "Save"}
    </GlassButton>
  );
}

export type SortTabsProps = { order: SortOrder; onOrder: (order: SortOrder) => void };

export function SortTabs({ order, onOrder }: SortTabsProps) {
  return (
    <GlassTabs
      aria-label="Sort comments"
      className="SortTabs"
      size="sm"
      value={order}
      onValueChange={onOrder}
      options={[
        { value: "top", label: "Top" },
        { value: "newest", label: "Newest" },
      ]}
    />
  );
}

const MAX_LENGTH = 4000;
/** The counter appears only once the limit is close enough to matter. */
const COUNTER_FROM = 3500;

export type ComposerProps = {
  label: string;
  placeholder: string;
  submitLabel: string;
  pendingLabel: string;
  /** Text to start from, when an existing comment is being edited. */
  initial?: string;
  /** One line until it is focused, for the box that is always on the page. */
  isCollapsible?: boolean;
  /** Who is posting, shown under the box with a way out. */
  account?: { name: string; onSignOut: () => void };
  /** Throws with a message for the reader when the comment was not accepted. */
  onSubmit: (body: string) => Promise<void>;
  onCancel?: () => void;
};

export function Composer({
  label,
  placeholder,
  submitLabel,
  pendingLabel,
  initial = "",
  isCollapsible = false,
  account,
  onSubmit,
  onCancel,
}: ComposerProps) {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [body, setBody] = useState(initial);
  const [isOpen, setOpen] = useState(!isCollapsible);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(0);

  const cancel = (): void => {
    setError("");
    if (isCollapsible) {
      setBody("");
      setOpen(false);
      field.current?.blur();
    }
    onCancel?.();
  };

  const submit = async (): Promise<void> => {
    setError("");
    try {
      await onSubmit(body);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "That did not go through. Try again.");
      throw reason;
    }
    if (isCollapsible) {
      setBody("");
      setOpen(false);
      setSent((count) => count + 1);
    }
  };

  return (
    <GlassCard
      className={`comment-form ${isOpen ? "comment-form--open" : ""} rounded-[22px]`}
      role="group"
      aria-label={label}
    >
      <label className="visually-hidden" htmlFor={id}>
        {label}
      </label>
      <textarea
        ref={field}
        id={id}
        className="comment-form__input"
        value={body}
        rows={isOpen ? 3 : 1}
        maxLength={MAX_LENGTH}
        placeholder={placeholder}
        aria-describedby={error ? `${id}-error` : undefined}
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- a reply or edit box opens because the reader asked to type in it
        autoFocus={!isCollapsible}
        onFocus={() => setOpen(true)}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && body === initial) cancel();
        }}
      />

      {isOpen && (
        <div className="comment-form__foot">
          <p className="comment-form__help">
            {body.length >= COUNTER_FROM ? (
              <span className="comment-form__counter">{`${body.length} / ${MAX_LENGTH}`}</span>
            ) : account ? (
              <>
                {"Posting as "}
                <strong>{account.name}</strong>
                {" · "}
                <button type="button" className="comment-form__signout" onClick={account.onSignOut}>
                  Sign out
                </button>
              </>
            ) : (
              "Markdown works"
            )}
          </p>
          <div className="comment-form__buttons">
            <button type="button" className="comment-form__cancel" onClick={cancel}>
              Cancel
            </button>
            <GlassActionButton
              className="comment-form__submit bg-[color:var(--glass-accent)] text-white"
              material="tinted"
              size="sm"
              disabled={body.trim() === ""}
              onAction={submit}
              pendingLabel={pendingLabel}
              errorLabel="Try again"
              resetKey={sent}
            >
              {submitLabel}
            </GlassActionButton>
          </div>
        </div>
      )}

      {error !== "" && (
        <p className="comment-form__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </GlassCard>
  );
}
