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
