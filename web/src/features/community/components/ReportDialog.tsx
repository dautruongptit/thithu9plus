import { useState } from "react";
import { REPORT_REASONS } from "../config";
import Modal from "./Modal";

export default function ReportDialog({ onClose, onSend }: { onClose: () => void; onSend: (reason: string, description: string) => void }) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [description, setDescription] = useState("");
  return (
    <Modal title="Báo cáo nội dung" confirm="Gửi báo cáo" onClose={onClose} onConfirm={() => onSend(reason, description)}>
      <fieldset>
        <legend className="sr-only">Lý do</legend>
        {REPORT_REASONS.map((r) => (
          <label key={r} className="flex min-h-11 items-center gap-2 lg:min-h-8"><input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />{r}</label>
        ))}
      </fieldset>
      <label className="mt-2 block text-xs font-semibold">Mô tả thêm (không bắt buộc)
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} className="mt-1 w-full rounded-lg border border-line p-2 text-sm font-normal" /></label>
    </Modal>
  );
}
