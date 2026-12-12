import { Field, FieldLabel } from "@ui-sdk/react/field";
import { useRef, useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import compassSvg from "~icons/lucide/compass?raw";
import ellipsisSvg from "~icons/lucide/ellipsis?raw";
import fileTextSvg from "~icons/lucide/file-text?raw";
import tagSvg from "~icons/lucide/tag?raw";

import {
  GlassActionButton,
  GlassBadge,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassCard,
  GlassSlideToConfirm,
  GlassTabs,
} from "../liquid-glass";
import { Checkbox } from "../liquid-glass/controls/Checkbox";
import { RangeSlider } from "../liquid-glass/controls/RangeSlider";
import { Switch } from "../liquid-glass/controls/Switch";
import {
  GlassAccordion,
  GlassAccordionClose,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionNext,
  GlassAccordionPrevious,
  GlassAccordionTrigger,
} from "../liquid-glass/glass-accordion";
import { GlassDateReel } from "../liquid-glass/glass-date-reel";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
} from "../liquid-glass/glass-dialog";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "../liquid-glass/glass-dropdown-menu";
import { GlassInput, GlassInputError } from "../liquid-glass/glass-input";
import {
  GlassMenu,
  GlassMenuContent,
  GlassMenuItem,
  GlassMenuSeparator,
  GlassMenuTrigger,
} from "../liquid-glass/glass-menu";
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from "../liquid-glass/glass-popover";
import { GlassSearch, type GlassSearchItem } from "../liquid-glass/glass-search";
import { GlassSelect } from "../liquid-glass/glass-select";
import { sweepFrom, sweepPage } from "../liquid-glass/glass-sweep";
import { toast } from "../liquid-glass/glass-toast";
import { sweepColors } from "../../lib/sweep-colors";

export type Post = { readonly title: string; readonly href: string; readonly image: string };

/** A Lucide icon, inlined from the SVG string unplugin-icons builds at compile time. */
const Icon = ({ svg }: { svg: string }) => (
  <span aria-hidden className="inline-flex size-5" dangerouslySetInnerHTML={{ __html: svg }} />
);

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function ButtonDemo() {
  return (
    <>
      <GlassButton onClick={() => toast("Clear glass")}>Clear</GlassButton>
      <GlassButton material="tinted" className="bg-[color:var(--glass-accent)] text-white">
        Tinted
      </GlassButton>
      <GlassButton size="sm">Small</GlassButton>
      <GlassButton size="lg">Large</GlassButton>
      <GlassButton size="xl">Extra large</GlassButton>
      <GlassButton disabled>Disabled</GlassButton>
    </>
  );
}

export function ActionButtonDemo() {
  return (
    <GlassActionButton
      material="tinted"
      className="bg-[color:var(--paper-ink)] text-[color:var(--paper-card)]"
      pendingLabel="Publishing"
      successLabel="Published"
      resetAfter={2000}
      onAction={() => wait(1500)}
    >
      Publish
    </GlassActionButton>
  );
}

export function TabsDemo() {
  const [view, setView] = useState<string | null>("writing");
  return (
    <GlassTabs
      aria-label="Section"
      value={view}
      onValueChange={setView}
      options={[
        { value: "writing", label: "Writing" },
        { value: "notes", label: "Notes" },
        { value: "about", label: "About" },
      ]}
    />
  );
}

export function BadgeDemo() {
  return (
    <GlassCard className="relative w-64 p-5">
      <p className="font-semibold">Vite 8 ships Rolldown</p>
      <p className="text-sm opacity-70">An article, with a badge on its corner.</p>
      <GlassBadge className="absolute -top-3 -right-3">New</GlassBadge>
    </GlassCard>
  );
}

export function SlideDemo() {
  return (
    <GlassSlideToConfirm
      className="w-full max-w-sm"
      pendingLabel="Sending"
      successLabel="Sent"
      resetAfter={2000}
      onConfirm={() => wait(1200)}
    >
      Slide to send the newsletter
    </GlassSlideToConfirm>
  );
}

export function CardDemo({ posts }: { posts: readonly Post[] }) {
  const post = posts[0];
  return (
    <GlassCard className="w-72 max-w-full p-5">
      <p className="text-sm opacity-70">Latest</p>
      <p className="mt-1 font-semibold">{post?.title ?? "No articles yet"}</p>
    </GlassCard>
  );
}

export function ButtonGroupDemo() {
  return (
    <GlassButtonGroup aria-label="Article">
      <GlassButtonGroupItem onClick={() => toast("Liked")}>Like</GlassButtonGroupItem>
      <GlassButtonGroupItem onClick={() => toast("Link copied")}>Share</GlassButtonGroupItem>
      <GlassButtonGroupSeparator />
      <GlassButtonGroupItem reveal="Tags" onClick={() => toast("Tags")}>
        <Icon svg={tagSvg} />
      </GlassButtonGroupItem>
    </GlassButtonGroup>
  );
}

export function SliderDemo() {
  const [value, setValue] = useState(60);
  return <RangeSlider label="Volume" value={value} onChange={setValue} />;
}

export function SwitchDemo() {
  const [on, setOn] = useState(false);
  return (
    <Switch
      label="Email me new posts"
      description="About once a month"
      checked={on}
      onChange={setOn}
    />
  );
}

export function CheckboxDemo() {
  const [checked, setChecked] = useState(true);
  return (
    <>
      <Checkbox label="Remember this device" checked={checked} onChange={setChecked} />
      <Checkbox
        label="Circle"
        shape="circle"
        checked={!checked}
        onChange={(next) => setChecked(!next)}
      />
    </>
  );
}

export function SelectDemo() {
  const [topic, setTopic] = useState<string | null>(null);
  return (
    <GlassSelect
      label="Topic"
      placeholder="Choose a topic"
      value={topic}
      onValueChange={setTopic}
      className="w-64 max-w-full"
      options={[
        { value: "build", label: "Build infrastructure" },
        { value: "types", label: "Type systems" },
        { value: "design", label: "Design systems" },
        { value: "perf", label: "Performance", disabled: true },
      ]}
    />
  );
}

export function DropdownMenuDemo() {
  return (
    <GlassDropdownMenu over="center">
      <GlassDropdownMenuTrigger>Options</GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent>
        <GlassDropdownMenuItem onSelect={() => toast("Renamed")}>Rename</GlassDropdownMenuItem>
        <GlassDropdownMenuItem onSelect={() => toast("Duplicated")}>
          Duplicate
        </GlassDropdownMenuItem>
        <GlassDropdownMenuSeparator />
        <GlassDropdownMenuItem destructive onSelect={() => toast("Deleted")}>
          Delete
        </GlassDropdownMenuItem>
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  );
}

export function PopoverDemo() {
  return (
    <GlassPopover>
      <GlassPopoverTrigger>Remind me</GlassPopoverTrigger>
      <GlassPopoverContent>
        <GlassPopoverTitle>Remind me</GlassPopoverTitle>
        <GlassPopoverClose onClick={() => toast("In an hour")}>In an hour</GlassPopoverClose>
        <GlassPopoverClose onClick={() => toast("Tomorrow morning")}>
          Tomorrow morning
        </GlassPopoverClose>
      </GlassPopoverContent>
    </GlassPopover>
  );
}

export function MenuDemo() {
  return (
    <GlassMenu>
      <GlassMenuTrigger aria-label="More" className="w-12 px-0">
        <Icon svg={ellipsisSvg} />
      </GlassMenuTrigger>
      <GlassMenuContent align="center">
        <GlassMenuItem onSelect={() => toast("Saved")}>Save for later</GlassMenuItem>
        <GlassMenuItem onSelect={() => toast("Link copied")}>Copy link</GlassMenuItem>
        <GlassMenuSeparator />
        <GlassMenuItem destructive onSelect={() => toast("Hidden")}>
          Hide this post
        </GlassMenuItem>
      </GlassMenuContent>
    </GlassMenu>
  );
}

const TOPICS = [
  "Build infrastructure",
  "Type systems",
  "Design systems",
  "Performance",
  "Accessibility",
];

export function SearchDemo({ posts }: { posts: readonly Post[] }) {
  return (
    <GlassSearch
      label="Search"
      placeholder="Search"
      className="w-full max-w-md"
      onAction={(item, layer) => toast(`${layer.label}: ${item.label}`)}
      layers={[
        {
          value: "writing",
          label: "Writing",
          icon: <Icon svg={fileTextSvg} />,
          items: posts.map((post) => ({ value: post.href, label: post.title })),
        },
        {
          value: "pages",
          label: "Pages",
          icon: <Icon svg={compassSvg} />,
          items: [
            { value: "/", label: "Home" },
            { value: "/about/", label: "About", description: "Who writes this" },
            { value: "/motion/", label: "Motion lab" },
          ],
        },
        {
          value: "topics",
          label: "Topics",
          icon: <Icon svg={tagSvg} />,
          // Answers after a delay, to show a layer that joins the list late.
          search: async (query, signal): Promise<GlassSearchItem[]> => {
            await wait(600);
            if (signal.aborted) return [];
            const needle = query.toLowerCase();
            return TOPICS.filter((topic) => topic.toLowerCase().includes(needle)).map((topic) => ({
              value: topic,
              label: topic,
            }));
          },
        },
      ]}
    />
  );
}

const handleSubscribe = (event: SubmitEvent<HTMLFormElement>) => {
  event.preventDefault();
  toast.success("Subscribed");
};

export function InputDemo() {
  return (
    <form onSubmit={handleSubscribe} className="flex w-full max-w-sm flex-col gap-3">
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <GlassInput
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          clearLabel="Clear email"
        />
        <GlassInputError match="valueMissing">Enter your email address.</GlassInputError>
        <GlassInputError match="typeMismatch">Enter a valid email address.</GlassInputError>
      </Field>
      <GlassButton type="submit">Subscribe</GlassButton>
    </form>
  );
}

export function DialogDemo() {
  return (
    <GlassDialog>
      <GlassDialogTrigger>Unpublish</GlassDialogTrigger>
      <GlassDialogContent>
        <GlassDialogTitle>Unpublish this article?</GlassDialogTitle>
        <GlassDialogDescription>
          It leaves the feed and the RSS. You can publish it again from the studio.
        </GlassDialogDescription>
        <GlassDialogFooter>
          <GlassDialogClose>Cancel</GlassDialogClose>
          <GlassDialogClose variant="solid" onClick={() => toast("Unpublished")}>
            Unpublish
          </GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
}

export function AccordionDemo() {
  return (
    <GlassAccordion>
      <GlassAccordionPrevious />
      <GlassAccordionNext />
      <GlassAccordionList>
        <GlassAccordionItem value="writing">
          <GlassAccordionTrigger>Writing</GlassAccordionTrigger>
          <GlassAccordionContent>
            Long pieces on build tools, types and design systems.
          </GlassAccordionContent>
        </GlassAccordionItem>
        <GlassAccordionItem value="notes">
          <GlassAccordionTrigger>Notes</GlassAccordionTrigger>
          <GlassAccordionContent>
            Short entries in the feed, between the articles.
          </GlassAccordionContent>
        </GlassAccordionItem>
        <GlassAccordionItem value="feed">
          <GlassAccordionTrigger>Feed</GlassAccordionTrigger>
          <GlassAccordionContent>Everything above, as RSS.</GlassAccordionContent>
        </GlassAccordionItem>
      </GlassAccordionList>
      <GlassAccordionClose />
    </GlassAccordion>
  );
}

export function ToastDemo() {
  return (
    <>
      <GlassButton onClick={() => toast("Draft saved")}>Plain</GlassButton>
      <GlassButton onClick={() => toast.success("Published", { description: "Live on the feed" })}>
        Success
      </GlassButton>
      <GlassButton
        onClick={() =>
          toast("Comment hidden", { action: { label: "Undo", onAction: () => toast("Restored") } })
        }
      >
        With undo
      </GlassButton>
      <GlassButton onClick={() => toast.error("Not saved", { description: "You are offline." })}>
        Error
      </GlassButton>
    </>
  );
}

export function DateReelDemo() {
  return <GlassDateReel aria-label="Publish at" minuteStep={5} />;
}

/** `onTurn` flips every stage's backdrop, so the sweep has a visible page to turn to. */
export function SweepDemo({ onTurn }: { onTurn: () => void }) {
  const turning = useRef(false);
  const play = (button: Element) => {
    if (turning.current) return;
    turning.current = true;
    const work = wait(300);
    const change = () => {
      turning.current = false;
      flushSync(onTurn);
    };
    // false: nothing plays (reduced motion, no WebGL, no view transitions), so turn it plainly.
    if (!sweepPage({ ...sweepFrom(button), colors: sweepColors(), work, change }))
      void work.then(change);
  };
  return <GlassButton onClick={(event) => play(event.currentTarget)}>Turn the page</GlassButton>;
}
