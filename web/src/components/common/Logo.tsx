/** The "Sĩ Tử 9+" brand lockup: a 9+ badge plus the wordmark. */
export function Logo({ size = "md", onDark = false }: { size?: "sm" | "md"; onDark?: boolean }) {
  const badge = size === "sm" ? "size-8 text-[13px]" : "size-9 text-sm";
  const word = size === "sm" ? "text-base" : "text-lg";
  return (
    <span className="inline-flex items-center gap-2 font-extrabold tracking-tight">
      <span className={`grid place-items-center rounded-xl bg-indigo-brand font-mono font-extrabold text-white ${badge}`}>9+</span>
      <span className={`${word} ${onDark ? "text-white" : "text-ink"}`}>
        Sĩ Tử <span className="text-indigo-brand">9+</span>
      </span>
    </span>
  );
}
