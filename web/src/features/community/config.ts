/** Limits the forms follow; the server checks them again. */
export const CONFIG = {
  pageSize: 10,
  content: { max: 8000 },
  answer: { min: 10, max: 8000 },
  comment: { max: 600 },
  files: {
    maxCount: 3,
    imageTypes: ["image/jpeg", "image/png", "image/webp"],
    documentTypes: ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"],
    maxImageInput: 8 * 1024 * 1024, // before shrinking
    maxImageSide: 1200,
    maxDocument: 700 * 1024,
  },
};

export const REPORT_REASONS = ["Spam", "Nội dung sai lệch", "Xúc phạm hoặc quấy rối", "Nội dung không phù hợp", "Vi phạm bản quyền", "Lý do khác"];
export const ROLE_NAME = { student: "Học sinh", teacher: "Giáo viên", expert: "Chuyên gia", admin: "Quản trị viên" } as const;
