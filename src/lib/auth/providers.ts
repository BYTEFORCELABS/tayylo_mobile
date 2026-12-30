// Social sign-in switches. Both are off for now: the app offers email and
// password only. Apple's native sign-in needs the backend's Apple keys set up
// before it works (App Review rejected 1.1 because it errored), and Google
// still needs a native client.
//
// To bring one back, set it to true. The code paths are all still in place:
// the buttons on the sign-in screen (src/app/auth/index.tsx) and the
// "Sign in with Apple" row in Settings (src/features/settings/sign-in-methods.tsx).

export const APPLE_SIGN_IN_ENABLED = false;
export const GOOGLE_SIGN_IN_ENABLED = false;

export const SOCIAL_SIGN_IN_ENABLED = APPLE_SIGN_IN_ENABLED || GOOGLE_SIGN_IN_ENABLED;
