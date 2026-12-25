import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "inline-flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full text-body font-semibold whitespace-nowrap transition-[background-color,border-color,color,translate] duration-150 ease-out outline-none select-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary px-6 text-primary-foreground hover:bg-primary-hover",
        outline: "border-2 border-edge px-6 hover:bg-muted",
        ghost: "min-w-12 px-4 hover:bg-muted",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Button({ className, variant, ...props }: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive data-slot="button" className={cn(buttonVariants({ variant, className }))} {...props} />
}

export { Button }
