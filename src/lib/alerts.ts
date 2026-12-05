import toast from 'react-hot-toast';
import Swal from 'sweetalert2';

export interface ConfirmDialogOptions {
  title: string;
  text: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

/**
 * VIP Setup branded SweetAlert2 confirmation dialog (safe in iframe — never uses window.confirm).
 */
export async function confirmAction({
  title,
  text,
  confirmText = 'Yes, Confirm',
  cancelText = 'Cancel',
  danger = false,
}: ConfirmDialogOptions): Promise<boolean> {
  const result = await Swal.fire({
    title,
    text,
    icon: danger ? 'warning' : 'question',
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    focusCancel: danger,
    background: '#FFFDF9',
    color: '#1C1513',
    iconColor: danger ? '#C6231D' : '#FFB412',
    confirmButtonColor: danger ? '#C6231D' : '#1C1513',
    cancelButtonColor: '#E8DDD2',
    customClass: {
      popup: 'rounded-2xl border border-[#F0DCD6] shadow-2xl',
      title: 'font-display text-xl font-bold text-[#1C1513]',
      htmlContainer: 'text-sm text-[#5F4F47]',
      confirmButton: 'rounded-lg px-5 py-2.5 text-xs font-bold tracking-wide',
      cancelButton: 'rounded-lg px-5 py-2.5 text-xs font-bold text-[#3B2E2A]',
    },
  });

  return Boolean(result.isConfirmed);
}

/**
 * VIP Setup branded SweetAlert2 celebratory alert for major actions (e.g., confirmed order).
 */
export async function showSuccessAlert(title: string, text: string) {
  await Swal.fire({
    title,
    text,
    icon: 'success',
    confirmButtonText: 'Track Live Order',
    background: '#FFFDF9',
    color: '#1C1513',
    iconColor: '#16A34A',
    confirmButtonColor: '#C6231D',
    customClass: {
      popup: 'rounded-2xl border border-[#F0DCD6] shadow-2xl',
      title: 'font-display text-xl font-bold text-[#1C1513]',
      htmlContainer: 'text-sm text-[#5F4F47]',
      confirmButton: 'rounded-lg px-6 py-2.5 text-xs font-bold tracking-wide',
    },
  });
}

export const notify = {
  success: (message: string) =>
    toast.success(message, {
      style: {
        background: '#1C1513',
        color: '#FFFDF9',
        border: '1px solid #FFB412',
        borderRadius: '12px',
        fontSize: '13px',
        fontWeight: 600,
      },
      iconTheme: {
        primary: '#FFB412',
        secondary: '#1C1513',
      },
    }),
  error: (message: string) =>
    toast.error(message, {
      style: {
        background: '#FFFDF9',
        color: '#9E1612',
        border: '1px solid #C6231D',
        borderRadius: '12px',
        fontSize: '13px',
        fontWeight: 600,
      },
      iconTheme: {
        primary: '#C6231D',
        secondary: '#FFFDF9',
      },
    }),
  info: (message: string) =>
    toast(message, {
      style: {
        background: '#FFFDF9',
        color: '#1C1513',
        border: '1px solid #F0DCD6',
        borderRadius: '12px',
        fontSize: '13px',
        fontWeight: 600,
      },
    }),
};
