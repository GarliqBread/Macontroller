import { AlertDialog } from "@base-ui/react/alert-dialog";

export interface Confirmation {
  title: string;
  description: string;
  actionLabel: string;
  onConfirm: () => void;
}

interface ConfirmDialogProps extends Confirmation {
  onClose: () => void;
}

export default function ConfirmDialog({
  title,
  description,
  actionLabel,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <AlertDialog.Root
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]" />
        <AlertDialog.Popup className="studio-menu-surface fixed top-1/2 left-1/2 z-50 w-82.5 -translate-x-1/2 -translate-y-1/2 rounded-[10px] p-4 text-[#f2f2f7] outline-none">
          <AlertDialog.Title className="text-[13px] font-semibold text-white">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-1 text-[12px] text-[#a6a6ad]">
            {description}
          </AlertDialog.Description>
          <div className="mt-4 flex justify-end gap-2">
            <AlertDialog.Close className="studio-btn h-6.25 rounded-md border border-white/10 px-3 text-[12px] text-[#e8ecf4]">
              Cancel
            </AlertDialog.Close>
            <button
              type="button"
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className="h-6.25 rounded-md bg-[#dc2626] px-3 text-[12px] font-medium text-white hover:bg-[#ef4444]"
            >
              {actionLabel}
            </button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
