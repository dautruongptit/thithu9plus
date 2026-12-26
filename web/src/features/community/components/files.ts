import { CONFIG } from "../config";
import type { Attachment } from "../types";

const F = CONFIG.files;
/** Names a file until the server gives it a number. */
const localId = () => "f-" + Math.random().toString(36).slice(2, 10);
export const ACCEPT = [...F.imageTypes, ...F.documentTypes].join(",");
export const isImage = (a: Attachment) => a.type.startsWith("image/");
export const sizeText = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

const dataUrl = (blob: Blob) => new Promise<string>((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(r.result as string);
  r.onerror = () => fail(new Error("Không đọc được tệp."));
  r.readAsDataURL(blob);
});

/** Checks type and size. Pictures are redrawn smaller (which also drops location data). */
export async function toAttachment(file: File): Promise<Attachment> {
  if (F.imageTypes.includes(file.type)) {
    if (file.size > F.maxImageInput) throw new Error(`Ảnh "${file.name}" quá lớn (tối đa ${sizeText(F.maxImageInput)}).`);
    const picture = await createImageBitmap(file).catch(() => { throw new Error(`"${file.name}" không phải ảnh hợp lệ.`); });
    const scale = Math.min(1, F.maxImageSide / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    const url = canvas.toDataURL("image/jpeg", 0.8);
    return { id: localId(), name: file.name, type: "image/jpeg", size: Math.round(url.length * 0.75), url };
  }
  if (!F.documentTypes.includes(file.type)) throw new Error(`"${file.name}": chỉ nhận ảnh JPG, PNG, WEBP hoặc tài liệu PDF, DOCX, TXT.`);
  if (file.size > F.maxDocument) throw new Error(`"${file.name}" quá lớn (tài liệu tối đa ${sizeText(F.maxDocument)}).`);
  return { id: localId(), name: file.name, type: file.type, size: file.size, url: await dataUrl(file) };
}
