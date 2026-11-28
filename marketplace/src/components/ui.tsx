import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-100 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 max-sm:min-h-[44px]",
  {
    variants: {
      variant: {
        primary: "bg-brand text-brand-foreground hover:bg-brand-200",
        outline: "border border-border bg-surface hover:bg-surface-hover hover:text-foreground",
        ghost: "hover:bg-surface-hover hover:text-foreground",
        secondary: "border border-border bg-surface text-foreground hover:bg-surface-hover",
      },
      size: { sm: "px-2 py-1.5 text-xs", icon: "p-1.5", default: "" },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

export function Button({
  variant,
  size,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border border-border bg-surface/70 p-5",
        className,
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "muted",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "good" | "warn" | "bad" | "info" | "muted" | "brand";
}) {
  const tones = {
    good: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-400",
    warn: "bg-amber-500/15 text-amber-800 dark:text-amber-400",
    bad: "bg-red-500/15 text-red-700 dark:text-red-400",
    info: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
    muted: "bg-surface-hover text-muted",
    brand: "bg-brand-soft text-brand-text",
  } as const;
  return (
    <span
      className={cn(
        "inline-block rounded-md px-1.5 py-0.5 text-xs font-semibold",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function ExampleBadge({ className }: { className?: string }) {
  return (
    <Badge tone="warn" className={className} title="Fictional demo record. Not a real person or employer.">
      Example data
    </Badge>
  );
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  required,
  placeholder,
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  required?: boolean;
  placeholder?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-foreground">{label}</span>
      <input
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-brand/40 focus:ring-2"
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
    </label>
  );
}

export function TextArea({
  label,
  name,
  defaultValue,
  required,
  rows = 4,
  hint,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  required?: boolean;
  rows?: number;
  hint?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium text-foreground">{label}</span>
      <textarea
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-brand/40 focus:ring-2"
        name={name}
        defaultValue={defaultValue}
        required={required}
        rows={rows}
      />
      {hint ? <span className="mt-1 block text-xs text-faint">{hint}</span> : null}
    </label>
  );
}
