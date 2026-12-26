export default function Toast({ toast }: { toast: { ok: boolean; text: string } | null }) {
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center">
      {toast && <p className={`rounded-full px-5 py-3 text-sm font-bold text-white shadow-xl ${toast.ok ? "bg-emerald-700" : "bg-red-600"}`}>{toast.text}</p>}
    </div>
  );
}
