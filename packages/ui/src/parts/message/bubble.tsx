import * as React from "react"
import { mergeProps, renderElement, type PartProps } from "@ui-sdk/react/primitive"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@publikit/utils"
import { useMessageAlign, type MessageAlign } from "./message-align-context"

function BubbleGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="bubble-group"
      className={cn("flex min-w-0 flex-col gap-2", className)}
      {...props}
    />
  )
}

/**
 * Every variant sets the tones its content reads, so what sits inside a bubble never needs to
 * know which bubble it is in: `--bubble-muted` (secondary text), `--bubble-border` (rules and
 * quote bars), `--bubble-inset` (code and other inset surfaces) and `--bubble-link`.
 */
const bubbleVariants = cva(
  "group/bubble relative flex w-fit max-w-[80%] min-w-0 flex-col gap-1 data-[align=end]:self-end data-[variant=ghost]:max-w-full [--bubble-border:hsl(var(--border))] [--bubble-inset:color-mix(in_oklch,hsl(var(--foreground))_10%,transparent)] [--bubble-link:hsl(var(--primary))] [--bubble-muted:hsl(var(--muted-foreground))]",
  {
    variants: {
      variant: {
        default:
          "[--bubble-border:color-mix(in_oklch,hsl(var(--primary-foreground))_25%,transparent)] [--bubble-inset:color-mix(in_oklch,hsl(var(--primary-foreground))_18%,transparent)] [--bubble-link:hsl(var(--primary-foreground))] [--bubble-muted:color-mix(in_oklch,hsl(var(--primary-foreground))_85%,transparent)] *:data-[slot=bubble-content]:bg-primary *:data-[slot=bubble-content]:text-primary-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-primary/80",
        secondary:
          "*:data-[slot=bubble-content]:bg-secondary *:data-[slot=bubble-content]:text-secondary-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[color-mix(in_oklch,hsl(var(--secondary)),hsl(var(--foreground))_5%)]",
        muted:
          "*:data-[slot=bubble-content]:bg-muted [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[color-mix(in_oklch,hsl(var(--muted)),hsl(var(--foreground))_5%)]",
        tinted:
          "*:data-[slot=bubble-content]:bg-[oklch(from_hsl(var(--primary))_0.93_calc(c*0.4)_h)] *:data-[slot=bubble-content]:text-foreground dark:*:data-[slot=bubble-content]:bg-[oklch(from_hsl(var(--primary))_0.3_calc(c*0.4)_h)] [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[oklch(from_hsl(var(--primary))_0.88_calc(c*0.5)_h)] dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-[oklch(from_hsl(var(--primary))_0.35_calc(c*0.5)_h)]",
        outline:
          "*:data-[slot=bubble-content]:border-border *:data-[slot=bubble-content]:bg-background [&>[data-slot=bubble-content]:is(button,a):hover]:bg-muted [&>[data-slot=bubble-content]:is(button,a):hover]:text-foreground dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-input/30",
        ghost:
          "border-none *:data-[slot=bubble-content]:rounded-none *:data-[slot=bubble-content]:bg-transparent *:data-[slot=bubble-content]:p-0 [&>[data-slot=bubble-content]:is(button,a):hover]:bg-muted [&>[data-slot=bubble-content]:is(button,a):hover]:text-foreground dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-muted/50",
        destructive:
          "[--bubble-border:color-mix(in_oklch,hsl(var(--destructive))_30%,transparent)] [--bubble-text:color-mix(in_oklch,hsl(var(--destructive))_80%,hsl(var(--foreground)))] [--bubble-link:var(--bubble-text)] [--bubble-muted:var(--bubble-text)] *:data-[slot=bubble-content]:bg-destructive/10 *:data-[slot=bubble-content]:text-(--bubble-text) dark:*:data-[slot=bubble-content]:bg-destructive/20 [&>[data-slot=bubble-content]:is(button,a):hover]:bg-destructive/20 dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-destructive/30",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

/**
 * One chat bubble. `align` defaults to the side of the `Message` around it. `tail` squares the
 * corner that points at the sender; set it on the last bubble of a run.
 */
function Bubble({
  variant = "default",
  align,
  tail = false,
  className,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof bubbleVariants> & {
    align?: MessageAlign
    tail?: boolean
  }) {
  const side = useMessageAlign(align)
  return (
    <div
      data-slot="bubble"
      data-variant={variant}
      data-align={side}
      data-tail={tail ? "" : undefined}
      className={cn(bubbleVariants({ variant }), className)}
      {...props}
    />
  )
}

function BubbleContent({
  className,
  render,
  ...props
}: PartProps<"div">) {
  return renderElement(
    "div",
    mergeProps(
      {
        "data-slot": "bubble-content",
        className: cn(
          "w-fit max-w-full min-w-0 overflow-hidden rounded-2xl border border-transparent px-3 py-2 text-sm leading-relaxed wrap-break-word group-data-[align=end]/bubble:self-end group-data-[tail]/bubble:group-data-[align=end]/bubble:rounded-ee-sm group-data-[tail]/bubble:group-data-[align=start]/bubble:rounded-es-sm [button]:text-start [button,a]:transition-colors [button,a]:outline-none [button,a]:focus-visible:border-ring [button,a]:focus-visible:ring-3 [button,a]:focus-visible:ring-ring/50",
          className
        ),
      },
      props
    ),
    render
  )
}

/** A small secondary line inside the content: forwarded, pinned, edited. Icons size themselves. */
function BubbleMeta({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="bubble-meta"
      className={cn(
        "flex min-w-0 items-center gap-1 text-[0.6875rem] leading-4 text-(--bubble-muted) [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3",
        className
      )}
      {...props}
    />
  )
}

/** The message this one answers, quoted above the text. */
function BubbleQuote({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="bubble-quote"
      className={cn(
        "mb-1.5 min-w-0 border-s-2 border-(--bubble-border) ps-2 text-xs *:[p]:truncate *:[p]:text-(--bubble-muted)",
        className
      )}
      {...props}
    />
  )
}

/**
 * Actions for one bubble, floating above its outer edge. Hidden until the bubble (or the
 * `Message` around it) is hovered, holds focus, or has an open popup, so keyboard and touch
 * reach them too. Name them with `aria-label`.
 */
function BubbleActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="bubble-actions"
      className={cn(
        "pointer-events-none absolute bottom-full z-10 mb-1 flex items-center gap-0.5 rounded-lg border border-border bg-popover p-0.5 text-popover-foreground opacity-0 shadow-md transition-opacity before:absolute before:inset-x-0 before:top-full before:h-1.5 group-focus-within/bubble:pointer-events-auto group-focus-within/bubble:opacity-100 group-focus-within/message:pointer-events-auto group-focus-within/message:opacity-100 group-hover/bubble:pointer-events-auto group-hover/bubble:opacity-100 group-hover/message:pointer-events-auto group-hover/message:opacity-100 group-data-[align=end]/bubble:end-0 group-data-[align=start]/bubble:start-0 has-[[aria-expanded=true]]:pointer-events-auto has-[[aria-expanded=true]]:opacity-100",
        className
      )}
      {...props}
    />
  )
}

export { BubbleGroup, Bubble, BubbleContent, BubbleMeta, BubbleQuote, BubbleActions }

export type BubbleGroupProps = React.ComponentProps<typeof BubbleGroup>;
export type BubbleProps = React.ComponentProps<typeof Bubble>;
export type BubbleContentProps = React.ComponentProps<typeof BubbleContent>;
export type BubbleMetaProps = React.ComponentProps<typeof BubbleMeta>;
export type BubbleQuoteProps = React.ComponentProps<typeof BubbleQuote>;
export type BubbleActionsProps = React.ComponentProps<typeof BubbleActions>;
