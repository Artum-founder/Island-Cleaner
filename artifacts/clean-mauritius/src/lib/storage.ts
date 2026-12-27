const REF_KEY = "cm_ref";
const NEXT_KEY = "cm_next";

function attempt<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null; // storage can be blocked in private browsing
  }
}

export const getReferralCode = () => attempt(() => localStorage.getItem(REF_KEY));
export const setReferralCode = (code: string) => attempt(() => localStorage.setItem(REF_KEY, code));
export const clearReferralCode = () => attempt(() => localStorage.removeItem(REF_KEY));

/** Where to continue after signing in and onboarding. */
export const setNextPath = (path: string) => attempt(() => sessionStorage.setItem(NEXT_KEY, path));
export const takeNextPath = () =>
  attempt(() => {
    const next = sessionStorage.getItem(NEXT_KEY);
    sessionStorage.removeItem(NEXT_KEY);
    return next;
  });

const LOGIN_KEY = "cm_login_started";

/** Sign-in returns to "/", so this tells the landing page to carry the person onwards. */
export function markLoginStarted() {
  try {
    sessionStorage.setItem(LOGIN_KEY, "1");
  } catch {
    // storage unavailable: the landing page shows a Continue button instead
  }
}

export function takeLoginStarted(): boolean {
  try {
    const started = sessionStorage.getItem(LOGIN_KEY) === "1";
    sessionStorage.removeItem(LOGIN_KEY);
    return started;
  } catch {
    return false;
  }
}
