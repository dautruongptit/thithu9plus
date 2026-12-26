import { useEffect, useRef, useState } from "react";
import { btnGhost, btnPrimary } from "@/components/common";
import { OPEN_CONSENT, readConsent, saveConsent } from "@/lib/consent";
import { ROUTES } from "@/routes/routeConfig";

/** Cookie notice at the bottom until the visitor chooses, and the dialog to change the choice. */
export default function CookieConsent() {
  const [asking, setAsking] = useState(() => !readConsent());
  const [custom, setCustom] = useState(false);
  const [preferences, setPreferences] = useState(() => readConsent()?.preferences ?? true);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const open = () => { setPreferences(readConsent()?.preferences ?? true); setCustom(true); };
    addEventListener(OPEN_CONSENT, open);
    return () => removeEventListener(OPEN_CONSENT, open);
  }, []);
  useEffect(() => {
    if (custom) dialog.current?.showModal();
  }, [custom]);

  const choose = (value: boolean) => {
    saveConsent({ preferences: value });
    setPreferences(value);
    setAsking(false);
    setCustom(false);
  };

  return (
    <>
      {asking && !custom && (
        <section aria-label="Thông báo cookie" className="fixed inset-x-2 bottom-2 z-[70] mx-auto max-w-[1000px] rounded-2xl bg-ink p-4 text-white shadow-2xl sm:bottom-4 sm:flex sm:items-center sm:gap-5 sm:p-5">
          <div className="min-w-0 flex-1">
            <h2 className="text-base">Sĩ Tử 9+ tôn trọng quyền riêng tư của bạn</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">
              Trang dùng cookie để giữ đăng nhập và ghi nhớ lựa chọn của bạn, không dùng cho quảng cáo. Bạn đổi lại được bất kỳ lúc nào ở mục Cài đặt cookie cuối trang.{" "}
              <a href={"#" + ROUTES.privacy} className="font-bold text-lime-300 hover:underline">Chính sách bảo mật</a>
            </p>
          </div>
          <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
            <button type="button" onClick={() => setCustom(true)} className="min-h-11 flex-1 whitespace-nowrap rounded-xl border border-slate-500 px-4 text-sm font-bold hover:bg-white/10">Tùy chỉnh cookie</button>
            <button type="button" onClick={() => choose(true)} className="min-h-11 flex-1 whitespace-nowrap rounded-xl bg-indigo-brand px-4 text-sm font-bold hover:bg-indigo-700">Đồng ý tất cả</button>
          </div>
        </section>
      )}
      {custom && (
        <dialog ref={dialog} onClose={() => setCustom(false)} aria-labelledby="cookie-title"
          className="m-auto w-[min(92vw,30rem)] rounded-2xl border border-line bg-white p-5 text-ink shadow-2xl backdrop:bg-ink/50 sm:p-6">
          <h2 id="cookie-title" className="text-lg">Cài đặt cookie</h2>
          <ul className="mt-3 space-y-3 text-sm">
            <li className="rounded-xl border border-line p-3">
              <p className="flex justify-between gap-3 font-bold">Cần thiết<span className="shrink-0 text-xs font-semibold text-emerald-700">Luôn bật</span></p>
              <p className="mt-1 text-slate-600">Giữ bạn đăng nhập, bảo vệ tài khoản và lưu bài thi đang làm dở.</p>
            </li>
            <li className="rounded-xl border border-line p-3">
              <label className="flex cursor-pointer items-start justify-between gap-3">
                <span>
                  <span className="font-bold">Ghi nhớ tùy chọn</span>
                  <span className="mt-1 block text-slate-600">Nhớ email đăng nhập và màu nền phòng thi trên thiết bị này.</span>
                </span>
                <input type="checkbox" checked={preferences} onChange={(e) => setPreferences(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-indigo-brand" />
              </label>
            </li>
          </ul>
          <p className="mt-3 text-xs text-slate-500">Hiện trang không dùng cookie đo lường hay quảng cáo.</p>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setCustom(false)} className={btnGhost}>Đóng</button>
            <button type="button" onClick={() => choose(preferences)} className={btnPrimary}>Lưu lựa chọn</button>
          </div>
        </dialog>
      )}
    </>
  );
}
