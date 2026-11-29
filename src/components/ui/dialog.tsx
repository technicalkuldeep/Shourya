"use client"
// Dialog composition adapted from shadcn/ui (MIT). See docs/COMPONENT_REGISTRY.md.
import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"

export function WorkspaceDialog({ open, onOpenChange, title, children, restoreFocus, className }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: React.ReactNode; restoreFocus?: () => void; className?: string
}) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay" />
      <Dialog.Content className={className ? "dialog-content " + className : "dialog-content"} aria-describedby={undefined} onCloseAutoFocus={restoreFocus ? event => { event.preventDefault(); restoreFocus() } : undefined} onOpenAutoFocus={event => {
        const input = event.currentTarget instanceof HTMLElement ? event.currentTarget.querySelector<HTMLInputElement>('input:not([type="hidden"]):not([disabled])') : null
        if (input) { event.preventDefault(); input.focus() }
      }}>
        <div className="dialog-header"><Dialog.Title>{title}</Dialog.Title>
          <Dialog.Close className="icon-button" aria-label="Close"><X size={19} /></Dialog.Close>
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
