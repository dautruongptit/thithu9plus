import { useEffect, useRef, useState, type ReactNode } from "react";

export type Choice = { combo: string; area: string; province: string; group: string; year: string; from: string; to: string };

type Props = {
  value: Choice; empty: Choice; max: number;
  options: { combos: string[]; provinces: string[]; groups: string[] };
  years: string[]; areas: string[];
  onApply: (c: Choice) => void; onClose: () => void;
};

/** The blocks most students sit. */
const BLOCKS = ["A00", "A01", "B00", "B08", "C00", "C01", "D01", "D07"];

const chip = (on: boolean) =>
  `min-h-11 rounded-full border px-3.5 text-sm transition lg:min-h-9 ${on ? "border-indigo-brand bg-indigo-50 font-bold text-indigo-brand" : "border-line bg-slate-50 hover:border-indigo-300"}`;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-bold">{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/**
 * The filters in a popup. Choices are kept here and reach the list only with "Xem kết quả",
 * so "Đóng", Escape and a press outside leave the list as it was.
 */
export default function FilterDialog({ value, empty, max, options, years, areas, onApply, onClose }: Props) {
  const box = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(value);
  const set = (part: Partial<Choice>) => setDraft((d) => ({ ...d, ...part }));

  useEffect(() => {
    box.current?.showModal(); // traps focus and closes on Escape
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  /** One value per group; pressing the chosen chip again clears it. */
  const single = (key: "combo" | "group", list: string[]) => list.map((v) => (
    <button key={v} type="button" aria-pressed={draft[key] === v} onClick={() => set({ [key]: draft[key] === v ? "" : v })} className={chip(draft[key] === v)}>{v}</button>
  ));
  // a region and a province narrow the same thing, so choosing one drops the other
  const place = (key: "area" | "province", list: string[]) => list.map((v) => (
    <button key={v} type="button" aria-pressed={draft[key] === v} onClick={() => set({ area: "", province: "", [key]: draft[key] === v ? "" : v })} className={chip(draft[key] === v)}>{v}</button>
  ));
  // Score bands, lowest first. Neighbouring bands join into one range; "" is an open end.
  // None when the method is scored out of several totals (max 0).
  const bands: [string, string, string][] = max === 30
    ? [["15 – 18", "15", "18"], ["18 – 22", "18", "22"], ["22 – 24", "22", "24"], ["24 – 26", "24", "26"], ["26 – 28", "26", "28"], ["Từ 28", "28", ""]]
    : max === 40
      ? [["Dưới 28", "", "28"], ["28 – 32", "28", "32"], ["32 – 36", "32", "36"], ["Từ 36", "36", ""]]
      : max === 100
        ? [["Dưới 60", "", "60"], ["60 – 70", "60", "70"], ["70 – 80", "70", "80"], ["Từ 80", "80", ""]]
        : max === 150
          ? [["Dưới 80", "", "80"], ["80 – 90", "80", "90"], ["90 – 100", "90", "100"], ["Từ 100", "100", ""]]
          : max === 1200
            ? [["Dưới 700", "", "700"], ["700 – 800", "700", "800"], ["800 – 900", "800", "900"], ["Từ 900", "900", ""]]
            : [];
  // quick picks: they replace whatever is chosen
  const shortcuts: [string, string, string][] = max === 30 ? [["Trên 15", "15", ""], ["Dưới 20", "", "20"]] : [];
  const low = (t: string) => (t ? Number(t) : -Infinity);
  const high = (t: string) => (t ? Number(t) : Infinity);
  const chosen = !!(draft.from || draft.to);
  const inRange = (from: string, to: string) => chosen && low(from) >= low(draft.from) && high(to) <= high(draft.to);
  const exactly = (from: string, to: string) => draft.from === from && draft.to === to;

  /** Adds a band (filling any gap), or takes one off either end; the choice always stays one unbroken range. */
  const press = (from: string, to: string) => {
    if (!chosen) return set({ from, to });
    if (!inRange(from, to)) return set({ from: low(from) < low(draft.from) ? from : draft.from, to: high(to) > high(draft.to) ? to : draft.to });
    if (exactly(from, to)) return set({ from: "", to: "" });
    if (low(from) === low(draft.from)) return set({ from: to });
    if (high(to) === high(draft.to)) return set({ to: from });
    set({ from, to }); // one from the middle: keep just that one
  };

  return (
    <dialog ref={box} aria-label="Bộ lọc" onClose={onClose} onClick={(e) => { if (e.target === box.current) onClose(); }}
      className="m-auto w-[min(58rem,calc(100vw-1.5rem))] max-h-[85dvh] overflow-hidden rounded-2xl bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/40">
      <div className="flex max-h-[85dvh] flex-col">
        <div className="grid min-h-0 flex-1 content-start gap-x-8 gap-y-5 overflow-y-auto p-4 md:grid-cols-3 md:p-5">
          <Group title="Khối thi">
            {/* three to a row */}
            <div className="grid w-full max-w-72 grid-cols-3 gap-2">{single("combo", BLOCKS)}</div>
          </Group>
          <Group title="Khu vực">{place("area", areas)}</Group>
          <Group title="Tỉnh/thành phố">{place("province", options.provinces)}</Group>
          <Group title="Nhóm ngành">{single("group", options.groups)}</Group>
          {bands.length > 0 && <Group title="Khoảng điểm chuẩn">
            <p className="-mt-1 w-full text-xs text-slate-500">Chọn được nhiều khoảng liền nhau</p>
            {/* three to a row, lowest first */}
            <div className="grid w-full max-w-72 grid-cols-3 gap-2">
              {bands.map(([label, from, to]) => (
                <button key={label} type="button" aria-pressed={inRange(from, to)} onClick={() => press(from, to)} className={chip(inRange(from, to))}>{label}</button>
              ))}
              {shortcuts.map(([label, from, to]) => (
                <button key={label} type="button" aria-pressed={exactly(from, to)} onClick={() => set(exactly(from, to) ? { from: "", to: "" } : { from, to })} className={chip(exactly(from, to))}>{label}</button>
              ))}
            </div>
          </Group>}
          <Group title="Năm tuyển sinh">
            {years.map((y) => <button key={y} type="button" aria-pressed={draft.year === y} onClick={() => set({ year: y })} className={chip(draft.year === y)}>{y}</button>)}
          </Group>
        </div>
        <div className="grid shrink-0 grid-cols-[auto_1fr_1fr] items-center gap-2 border-t border-line p-3 md:px-5">
          <button type="button" onClick={() => setDraft(empty)} className="min-h-11 px-2 text-sm font-bold text-indigo-brand hover:underline">Xoá chọn</button>
          <button type="button" onClick={onClose} className="min-h-11 rounded-xl border border-line text-sm font-bold hover:bg-slate-50">Đóng</button>
          <button type="button" onClick={() => onApply(draft)} className="min-h-11 rounded-xl bg-indigo-brand text-sm font-bold text-white hover:bg-indigo-700">Xem kết quả</button>
        </div>
      </div>
    </dialog>
  );
}
