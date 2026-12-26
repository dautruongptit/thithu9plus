export const pill = "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-xs font-bold disabled:opacity-50 lg:min-h-8";
export const solid = pill + " border-indigo-brand bg-indigo-brand text-white hover:bg-indigo-700";
export const plain = pill + " border-line bg-white hover:bg-slate-50";
/** Runs a call and shows what happened; false when it failed. */
export type { Run } from "@/features/community/hooks";
