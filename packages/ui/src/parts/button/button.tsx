import * as React from "react";
import { Button as ButtonPrimitive } from "@ui-sdk/react/button";
import type { VariantProps } from "class-variance-authority";

import { cn } from "@publikit/utils";
import { useUiLabels } from "../../labels/ui-labels-context";
import { buttonVariants } from "./button-variants";

export type ButtonProps = React.ComponentProps<typeof ButtonPrimitive> & VariantProps<typeof buttonVariants>;

function Button({ className, variant, size, ...props }: ButtonProps) {
  const { loading } = useUiLabels();
  return (
    <ButtonPrimitive
      pendingAnnouncement={loading}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button };
