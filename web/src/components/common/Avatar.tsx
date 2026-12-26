const TONES = ["bg-mint", "bg-indigo-100", "bg-amber-100", "bg-rose-100", "bg-sky-100"];

/** "Nguyễn Văn An" -> "VA": the two words a Vietnamese name is told apart by. */
const initials = (name: string) => name.trim().split(/\s+/).slice(-2).map((w) => w.charAt(0)).join("").toUpperCase() || "?";

/** One look for a person everywhere: their picture, or their initials on a colour that follows the name. */
export function Avatar({ name, image, className = "size-8 text-xs" }: { name: string; image?: string | null; className?: string }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center overflow-hidden rounded-full font-extrabold text-ink ${TONES[name.length % TONES.length]} ${className}`}>
      {image ? <img src={image} alt="" className="size-full object-cover" /> : initials(name)}
    </span>
  );
}
