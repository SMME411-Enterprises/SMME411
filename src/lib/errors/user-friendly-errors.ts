export interface UserFriendlyError {
  message: string;
  action: string;
}

export const USER_FRIENDLY_ERRORS: Record<string, UserFriendlyError> = {
  // Auth errors
  'auth/invalid-email': {
    message: 'Please enter a valid email address (e.g., name@example.com)',
    action: 'Try again',
  },
  'auth/user-not-found': {
    message: 'No account found with this email address. Would you like to create one?',
    action: 'Create Account',
  },
  'auth/wrong-password': {
    message: 'Incorrect password. Please try again or reset your password.',
    action: 'Reset Password',
  },
  'auth/too-many-requests': {
    message: 'Too many login attempts. Please wait a moment and try again.',
    action: 'Try again',
  },
  
  // Verification errors
  'verification/cipc-failed': {
    message: "We couldn't verify your CIPC registration. Please check your registration number and try again.",
    action: 'Check and retry',
  },
  'verification/sars-failed': {
    message: "We couldn't verify your SARS clearance. Please ensure your tax number is correct.",
    action: 'Check and retry',
  },
  'verification/bank-failed': {
    message: "We couldn't verify your bank account. Please ensure your account details are correct.",
    action: 'Check and retry',
  },
  
  // Payment errors
  'payment/failed': {
    message: 'Your payment could not be processed. Please check your card details and try again.',
    action: 'Try again',
  },
  'payment/declined': {
    message: 'Your payment was declined by your bank. Please contact your bank for more information.',
    action: 'Try different payment method',
  },
  
  // General errors
  'general/network': {
    message: 'We\'re having trouble connecting. Please check your internet connection.',
    action: 'Try again',
  },
  'general/server': {
    message: 'We\'re experiencing technical difficulties. Our team has been notified.',
    action: 'Try again later',
  },
};

export function getErrorMessage(errorCode: string): string {
  const error = USER_FRIENDLY_ERRORS[errorCode];
  if (!error) {
    return 'Something went wrong. Please try again or contact support if the issue persists.';
  }
  return error.message;
}

export function getErrorAction(errorCode: string): string {
  const error = USER_FRIENDLY_ERRORS[errorCode];
  if (!error) {
    return 'Dismiss';
  }
  return error.action;
}
