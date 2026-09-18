// src/lib/ux/confirmation-dialog.ts

export type HighStakesAction = 
  | 'APPLY_FUNDING'
  | 'SUBMIT_SARS_PIN'
  | 'UPDATE_CIPC_BO'
  | 'SYNC_BANK_FEED'
  | 'EXECUTE_PAYMENT'
  | 'SUBMIT_TENDER';

export interface ConfirmationRequestOptions {
  actionType: HighStakesAction;
  title: string;
  description: string;
  businessName?: string;
  amount?: string;
  recipient?: string;
  consequences?: string[];
  confirmText?: string;
  cancelText?: string;
}

type DialogListener = (request: ConfirmationRequestOptions & { resolve: (confirmed: boolean) => void }) => void;

class ConfirmationDialogServiceManager {
  private listeners: Set<DialogListener> = new Set();

  public subscribe(listener: DialogListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public confirmAction(options: ConfirmationRequestOptions): Promise<boolean> {
    return new Promise((resolve) => {
      if (this.listeners.size === 0) {
        // Fallback to standard browser window.confirm if no React modal listener is active
        const fallbackText = `[HIGH-STAKES ACTION CONFIRMATION]\n\n${options.title}\n\n${options.description}\n\nDo you explicitly authorize this action for ${options.businessName || 'your enterprise'}?`;
        const confirmed = window.confirm(fallbackText);
        resolve(confirmed);
        return;
      }

      this.listeners.forEach((listener) => {
        listener({ ...options, resolve });
      });
    });
  }
}

export const ConfirmationDialogService = new ConfirmationDialogServiceManager();
