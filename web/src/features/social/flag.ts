/** Following, friends and messages are a browser-only preview: on while developing, off in a build unless VITE_SOCIAL=1. */
export const SOCIAL: boolean = import.meta.env.DEV || import.meta.env.VITE_SOCIAL === "1";
