import { ROUTES } from "@/routes/routeConfig";

const RETURN = "st9_return";

/** Remember where a visitor wanted to go, then send them to sign in. */
export function signInThenReturn(to = location.hash.replace(/^#/, "")) {
  sessionStorage.setItem(RETURN, to);
  location.hash = ROUTES.login;
}

export function takeReturnPath(): string | null {
  const to = sessionStorage.getItem(RETURN);
  sessionStorage.removeItem(RETURN);
  return to;
}
