import { ROUTES } from "@/routes/routeConfig";

/** Addresses account pages link to; kept apart so they need not load the community's data. */
export const socialPaths = {
  friends: `${ROUTES.qa}/ban-be`,
  blocked: `${ROUTES.settings}/da-chan`,
};
