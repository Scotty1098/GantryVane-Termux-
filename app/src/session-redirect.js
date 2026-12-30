const TOKEN_KEY = "gv_session_token";
const NOTICE_KEY = "gv_signin_notice";
export const SIGN_IN_AGAIN = "Please sign in again";

export function rememberSignInNotice(message = SIGN_IN_AGAIN) {
  sessionStorage.setItem(NOTICE_KEY, message);
}

export function takeSignInNotice() {
  const message = sessionStorage.getItem(NOTICE_KEY) || "";
  sessionStorage.removeItem(NOTICE_KEY);
  return message;
}

export function redirectToSignIn(message = SIGN_IN_AGAIN) {
  localStorage.removeItem(TOKEN_KEY);
  rememberSignInNotice(message);
  if (location.hash !== "#login-gantry") location.hash = "login-gantry";
  else window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export function isAuthFailure(status, error) {
  if (status === 401) return true;
  return /session invalid|session expired|authentication required|sign in/i.test(String(error || ""));
}
