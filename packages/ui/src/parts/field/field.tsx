import * as React from "react";
import {
  Field as FieldPrimitive,
  FieldControl,
  FieldDescription as FieldDescriptionPrimitive,
  FieldError as FieldErrorPrimitive,
  FieldGroup as FieldGroupPrimitive,
  FieldLabel as FieldLabelPrimitive,
  FieldLegend as FieldLegendPrimitive,
  FieldSet as FieldSetPrimitive,
} from "@ui-sdk/react/field";

import { cn } from "@publikit/utils";
import { useUiLabels, type UiLabels } from "../../labels/ui-labels-context";

export type FieldProps = React.ComponentProps<typeof FieldPrimitive>;
export type FieldLabelProps = React.ComponentProps<typeof FieldLabelPrimitive>;
export type FieldDescriptionProps = React.ComponentProps<typeof FieldDescriptionPrimitive>;
export type FieldErrorProps = React.ComponentProps<typeof FieldErrorPrimitive>;
export type FieldSetProps = React.ComponentProps<typeof FieldSetPrimitive>;
export type FieldLegendProps = React.ComponentProps<typeof FieldLegendPrimitive>;
export type FieldGroupProps = React.ComponentProps<typeof FieldGroupPrimitive>;
export type FieldControlProps = React.ComponentProps<typeof FieldControl>;

/**
 * Wires a control to its label, description and errors (`id`, `for`,
 * `aria-describedby`, `aria-invalid`). For form-library or server errors pass
 * `invalid` and render the message in `<FieldError match>`.
 */
function Field({ className, ...props }: FieldProps) {
  return <FieldPrimitive className={cn("grid gap-2", className)} {...props} />;
}

function FieldLabel({ className, ...props }: FieldLabelProps) {
  return (
    <FieldLabelPrimitive
      className={cn(
        "text-sm font-medium leading-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-70 data-[invalid]:text-destructive",
        className,
      )}
      {...props}
    />
  );
}

function FieldDescription({ className, ...props }: FieldDescriptionProps) {
  return <FieldDescriptionPrimitive className={cn("text-[0.8rem] text-muted-foreground", className)} {...props} />;
}

/**
 * The problems UI SDK words itself, in English only. The browser words every other one in the
 * reader's language. Drop this once the SDK takes the text: vercel-labs/ui#2118.
 */
const SDK_MESSAGES = new Map<string, keyof UiLabels["fieldError"]>([
  ["Enter a valid date.", "invalidDate"],
  ["Enter a valid time.", "invalidTime"],
  ["This date isn't available.", "unavailableDate"],
]);

/**
 * Shows when the field's control is invalid. Without children it says what the browser says, and
 * `UiLabels.fieldError` words the problems of a typed date or time.
 */
function FieldError({ className, children, ...props }: FieldErrorProps) {
  const { fieldError } = useUiLabels();
  return (
    <FieldErrorPrimitive className={cn("text-[0.8rem] font-medium text-destructive", className)} {...props}>
      {children === undefined
        ? ({ message }) => {
            const label = SDK_MESSAGES.get(message);
            return label ? fieldError[label] : message;
          }
        : children}
    </FieldErrorPrimitive>
  );
}

function FieldSet({ className, ...props }: FieldSetProps) {
  return <FieldSetPrimitive className={cn("grid min-w-0 gap-4", className)} {...props} />;
}

function FieldLegend({ className, ...props }: FieldLegendProps) {
  return <FieldLegendPrimitive className={cn("text-sm font-semibold", className)} {...props} />;
}

function FieldGroup({ className, ...props }: FieldGroupProps) {
  return <FieldGroupPrimitive className={cn("grid gap-4", className)} {...props} />;
}

export { Field, FieldControl, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet };
