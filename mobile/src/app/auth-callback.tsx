import { Redirect } from 'expo-router';

// Google sign-in returns to ecoapp://auth-callback. The sign-in screen finishes
// the sign-in itself; if the link opens this route, go home.
export default function AuthCallback() {
  return <Redirect href="/" />;
}
