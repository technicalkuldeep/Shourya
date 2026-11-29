"use client"
// Dialog composition adapted from shadcn/ui (MIT). See docs/COMPONENT_REGISTRY.md.
import * as Dialog from "@radix-ui/react-dialog"
import { X } from "lucide-react"

export function WorkspaceDialog({ open, onOpenChange, title, children }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: React.ReactNode
}) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay" />
      <Dialog.Content className="dialog-content" aria-describedby={undefined} onOpenAutoFocus={event => {
        const input = event.currentTarget instanceof HTMLElement ? event.currentTarget.querySelector("input") : null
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
