import githubSvg from "~icons/simple-icons/github?raw";
import googleSvg from "~icons/simple-icons/google?raw";

import { GlassButton } from "../liquid-glass/glass-button";

export type Provider = "github" | "google";

export type SignInButtonsProps = {
  methods: { github: boolean; google: boolean };
  /** The provider whose page is being opened, while it is. */
  opening: Provider | null;
  onProvider: (provider: Provider) => void;
  /** Where signing in with an address happens, when that is another page. */
  emailHref?: string;
};

const PROVIDERS: { id: Provider; name: string; mark: string }[] = [
  { id: "github", name: "GitHub", mark: githubSvg },
  { id: "google", name: "Google", mark: googleSvg },
];

export function SignInButtons({ methods, opening, onProvider, emailHref }: SignInButtonsProps) {
  return (
    <>
      {PROVIDERS.filter(({ id }) => methods[id]).map(({ id, name, mark }) => (
        <GlassButton
          key={id}
          className="w-full"
          size="lg"
          icon={
            <span
              className="GlassIcon"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: mark }}
            />
          }
          iconPosition="start"
          disabled={opening !== null}
          onClick={() => onProvider(id)}
        >
          {opening === id ? `Opening ${name}` : `Continue with ${name}`}
        </GlassButton>
      ))}
      {emailHref && (
        <GlassButton className="w-full" size="lg" asChild>
          <a href={emailHref} className="no-underline">
            Use an email address
          </a>
        </GlassButton>
      )}
    </>
  );
}

export type SubmitButtonProps = { label: string; isBusy: boolean };

/** Submits the form around it. */
export function SubmitButton({ label, isBusy }: SubmitButtonProps) {
  return (
    <GlassButton
      type="submit"
      className="w-full bg-[color:var(--glass-accent)] text-white"
      material="tinted"
      size="lg"
      disabled={isBusy}
    >
      {isBusy ? "Working" : label}
    </GlassButton>
  );
}
