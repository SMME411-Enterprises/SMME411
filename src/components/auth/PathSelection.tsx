// src/components/auth/PathSelection.tsx
import { GoogleOAuthButton } from './GoogleOAuthButton';

export function PathSelection({ onGoogleSignUp }: { onGoogleSignUp?: (user: any) => void }) {
  const handleGoogleSuccess = (user: any) => {
    if (onGoogleSignUp) {
      onGoogleSignUp(user);
    }
    // Redirect or handle success
  };

  const handleGoogleError = (error: string) => {
    console.error('Google sign-up error:', error);
    // Show error to user
  };

  return (
    <div className="space-y-4">
      <GoogleOAuthButton
        onSuccess={handleGoogleSuccess}
        onError={handleGoogleError}
        redirectTo="/auth/callback"
        label="Sign up with Google"
      />
      {/* Other sign-up options */}
    </div>
  );
}
