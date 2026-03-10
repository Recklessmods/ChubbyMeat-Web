import { useToast } from '../contexts/ToastContext';

export function useToastExamples() {
  const { addToast } = useToast();

  return {
    showSuccess: () => addToast({
      type: 'success',
      title: 'Success!',
      message: 'Operation completed successfully',
      sound: true,
    }),

    showError: () => addToast({
      type: 'error',
      title: 'Error!',
      message: 'Something went wrong',
      sound: true,
    }),

    showWarning: () => addToast({
      type: 'warning',
      title: 'Warning!',
      message: 'Please check this',
      sound: true,
    }),

    showInfo: () => addToast({
      type: 'info',
      title: 'Info',
      message: 'Here is some information',
      sound: true,
    }),

    showFriendRequest: () => addToast({
      type: 'info',
      title: 'New Friend Request',
      message: 'Someone wants to be your friend',
      sound: true,
    }),

    showMessage: () => addToast({
      type: 'success',
      title: 'New Message',
      message: 'You have a new message',
      sound: true,
    }),

    showPersistent: () => addToast({
      type: 'info',
      title: 'Important Notice',
      message: 'This notification will stay until you close it',
      duration: 0,
      sound: false,
    }),
  };
}
