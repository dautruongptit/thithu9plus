import { ROUTES } from "@/routes/routeConfig";

/** Addresses account pages link to; kept apart so they need not load the community's data. */
export const socialPaths = {
  friends: `${ROUTES.qa}/ban-be`,
  privacy: `${ROUTES.settings}/quyen-rieng-tu`,
  blocked: `${ROUTES.settings}/da-chan`,
};
