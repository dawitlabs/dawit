import { useRef, useState, type ReactNode } from "react";

import { useIslandMounted } from "../../lib/island";

import { GlassToaster } from "../liquid-glass/glass-toast";
import * as Demo from "./demos";

type Props = { readonly posts: readonly Demo.Post[] };

type Entry = {
  readonly name: string;
  readonly verb: string;
  readonly note: string;
  readonly demo: (context: { posts: readonly Demo.Post[]; turn: () => void }) => ReactNode;
};

/** Every component the kit ships, in the order its own docs list them, with the verb it is named by. */
const ENTRIES: readonly Entry[] = [
  {
    name: "GlassButton",
    verb: "press",
    note: "Clear and tinted glass, every size.",
    demo: () => <Demo.ButtonDemo />,
  },
  {
    name: "GlassActionButton",
    verb: "merge",
    note: "Press it: the arrow melts in while the action runs.",
    demo: () => <Demo.ActionButtonDemo />,
  },
  {
    name: "GlassTabs",
    verb: "travel",
    note: "The selection travels as a lens.",
    demo: () => <Demo.TabsDemo />,
  },
  {
    name: "GlassBadge",
    verb: "flow",
    note: "One short word, flowing through the glass.",
    demo: () => <Demo.BadgeDemo />,
  },
  {
    name: "GlassSlideToConfirm",
    verb: "drag",
    note: "Drag the thumb to the end; let go early and it springs back.",
    demo: () => <Demo.SlideDemo />,
  },
  {
    name: "GlassCard",
    verb: "hold",
    note: "Frosted glass holding real content.",
    demo: ({ posts }) => <Demo.CardDemo posts={posts} />,
  },
  {
    name: "GlassButtonGroup",
    verb: "share",
    note: "Three actions, one body of glass. The icon reveals its word.",
    demo: () => <Demo.ButtonGroupDemo />,
  },
  {
    name: "RangeSlider",
    verb: "slide",
    note: "Hold the thumb: it opens into a lens.",
    demo: () => <Demo.SliderDemo />,
  },
  {
    name: "Switch",
    verb: "flip",
    note: "The knob swells into a lens as it crosses.",
    demo: () => <Demo.SwitchDemo />,
  },
  {
    name: "Checkbox",
    verb: "tick",
    note: "Rounded and circle, under a cap of glass.",
    demo: () => <Demo.CheckboxDemo />,
  },
  {
    name: "GlassSelect",
    verb: "stretch",
    note: "The list swells out on a neck that snaps.",
    demo: () => <Demo.SelectDemo />,
  },
  {
    name: "GlassDropdownMenu",
    verb: "open",
    note: "The button unfolds into its menu.",
    demo: () => <Demo.DropdownMenuDemo />,
  },
  {
    name: "GlassPopover",
    verb: "unfold",
    note: "A small surface, right where the button was.",
    demo: () => <Demo.PopoverDemo />,
  },
  {
    name: "GlassMenu",
    verb: "grow",
    note: "The button's glass grows into the menu.",
    demo: () => <Demo.MenuDemo />,
  },
  {
    name: "GlassSearch",
    verb: "find",
    note: "Wait on the empty field and its layers bud off. Topics answers late.",
    demo: ({ posts }) => <Demo.SearchDemo posts={posts} />,
  },
  {
    name: "GlassInput",
    verb: "type",
    note: "Type to pull out the clear droplet; submit empty to see it shake.",
    demo: () => <Demo.InputDemo />,
  },
  {
    name: "GlassDialog",
    verb: "rise",
    note: "A pane rises over the dimmed page.",
    demo: () => <Demo.DialogDemo />,
  },
  {
    name: "GlassAccordion",
    verb: "part",
    note: "A pill grows into a card while the others make room.",
    demo: () => <Demo.AccordionDemo />,
  },
  {
    name: "GlassToaster",
    verb: "arrive",
    note: "The page leans in, and the toast comes up out of it.",
    demo: () => <Demo.ToastDemo />,
  },
  {
    name: "GlassDateReel",
    verb: "spin",
    note: "Flick a wheel; it glides and lands.",
    demo: () => <Demo.DateReelDemo />,
  },
  {
    name: "sweepPage",
    verb: "turn",
    note: "A wave crosses the screen, and the backdrops behind every demo turn.",
    demo: ({ turn }) => <Demo.SweepDemo onTurn={turn} />,
  },
];

const slug = (name: string) => name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();

function Backdrop({ posts, turned }: { posts: readonly Demo.Post[]; turned: boolean }) {
  return (
    <div aria-hidden className="glass-lab__backdrop" data-turned={turned ? "" : undefined}>
      <p className="glass-lab__words">{posts[0]?.title ?? "dawit.dev"}</p>
      {posts.map((post) => (
        <img key={post.href} className="glass-lab__card" src={post.image} alt="" loading="lazy" />
      ))}
    </div>
  );
}

export default function GlassLab({ posts }: Props) {
  const [turned, setTurned] = useState(false);
  const host = useRef<HTMLSpanElement>(null);
  const isMounted = useIslandMounted(host);
  const turn = () => setTurned((was) => !was);
  if (!isMounted) return null;
  return (
    <>
      <span ref={host} hidden />
      {ENTRIES.map((entry) => (
        <section key={entry.name} className="glass-lab__section" aria-labelledby={slug(entry.name)}>
          <h2 className="glass-lab__heading" id={slug(entry.name)}>
            {entry.name} <span className="glass-lab__verb">{entry.verb}</span>
          </h2>
          <p className="glass-lab__copy">{entry.note}</p>
          <div className="glass-lab__stage">
            <Backdrop posts={posts} turned={turned} />
            {entry.demo({ posts, turn })}
          </div>
        </section>
      ))}
      <GlassToaster side="bottom" align="end" />
    </>
  );
}
