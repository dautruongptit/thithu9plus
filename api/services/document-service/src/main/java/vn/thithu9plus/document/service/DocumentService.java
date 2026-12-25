package vn.thithu9plus.document.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.document.domain.DeletedSeed;
import vn.thithu9plus.document.domain.Document;
import vn.thithu9plus.document.dto.DocumentResponse;
import vn.thithu9plus.document.repository.DeletedSeedRepository;
import vn.thithu9plus.document.repository.DocumentRepository;
import vn.thithu9plus.document.seed.DocumentSeedData;
import vn.thithu9plus.document.storage.PdfStorage;

import java.util.List;

@Service
public class DocumentService {

    /** Same names as the filter on the documents page; the list API matches them exactly. */
    static final List<String> SUBJECTS = List.of("Toán", "Vật lí", "Hóa học", "Sinh học", "Tiếng Anh");

    private final DocumentRepository repository;
    private final DeletedSeedRepository deletedSeeds;
    private final PdfStorage storage;

    public DocumentService(DocumentRepository repository, DeletedSeedRepository deletedSeeds, PdfStorage storage) {
        this.repository = repository;
        this.deletedSeeds = deletedSeeds;
        this.storage = storage;
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> list(String subject, String keyword) {
        return repository.search(blankToNull(subject), blankToNull(keyword))
                .stream()
                .map(DocumentService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DocumentResponse get(long id) {
        return toResponse(require(id));
    }

    /** The file as an attachment; counts as one download. */
    @Transactional
    public DownloadFile download(long id) {
        Document doc = require(id);
        repository.incrementDownloads(id);
        return toFile(doc);
    }

    /** The same file for reading in the browser; does not count as a download. */
    @Transactional(readOnly = true)
    public DownloadFile preview(long id) {
        return toFile(require(id));
    }

    private DownloadFile toFile(Document doc) {
        return new DownloadFile(storage.resolve(doc.getFilePath()), safeName(doc.getId(), doc.getTitle()),
                doc.getContentType());
    }

    @Transactional
    public DocumentResponse upload(Long adminId, String title, String subject, String topic,
                                   String description, MultipartFile file) {
        Document doc = new Document();
        doc.setTitle(text("Tiêu đề", title, 255, true));
        doc.setSubject(text("Môn", subject, 100, true));
        doc.setTopic(text("Chủ đề", topic, 255, false));
        doc.setDescription(text("Mô tả", description, 2000, false));
        if (!SUBJECTS.contains(doc.getSubject())) {
            throw invalid("Môn phải là một trong: " + String.join(", ", SUBJECTS));
        }

        String stored = storage.store(file);
        doc.setFilePath(stored);
        doc.setFileSize(file.getSize());
        // Not the client's claim: PdfStorage has just checked that it is a PDF.
        doc.setContentType("application/pdf");
        doc.setUploadedBy(adminId);
        try {
            return toResponse(repository.saveAndFlush(doc));
        } catch (RuntimeException e) {
            storage.delete(stored);
            throw e;
        }
    }

    @Transactional
    public void delete(long id) {
        Document doc = require(id);
        repository.delete(doc);
        if (DocumentSeedData.isSeedFile(doc.getFilePath())) {
            deletedSeeds.save(new DeletedSeed(doc.getFilePath()));
        }
        // The file goes last: a failed database change must not leave a record without its file.
        repository.flush();
        storage.delete(doc.getFilePath());
    }

    private Document require(long id) {
        return repository.findById(id)
                .orElseThrow(() -> new BusinessException(404, "DOCUMENT_NOT_FOUND", "Không tìm thấy tài liệu"));
    }

    private static BusinessException invalid(String message) {
        return new BusinessException(400, "VALIDATION_ERROR", message);
    }

    /** Trims, turns blank into null and checks the limits. */
    private static String text(String label, String value, int max, boolean required) {
        String v = blankToNull(value == null ? null : value.strip());
        if (v == null && required) {
            throw invalid(label + " không được để trống");
        }
        if (v != null && v.length() > max) {
            throw invalid(label + " dài tối đa " + max + " ký tự");
        }
        return v;
    }

    private static String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }

    private static DocumentResponse toResponse(Document d) {
        return new DocumentResponse(d.getId(), d.getTitle(), d.getSubject(), d.getTopic(), d.getDescription(),
                d.getFileSize(), d.getContentType(), d.getDownloads(), d.getCreatedAt());
    }

    private static String safeName(Long id, String title) {
        // NFD does not decompose đ/Đ, so map them by hand ("có đáp án" -> "co-dap-an").
        String base = title == null ? "document" : title.replace('đ', 'd').replace('Đ', 'D');
        String ascii = java.text.Normalizer.normalize(base, java.text.Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replaceAll("[^a-zA-Z0-9-_]+", "-")
                .replaceAll("(^-+|-+$)", "");
        if (ascii.isBlank()) {
            ascii = "document";
        }
        return ascii + "-" + id + ".pdf";
    }
}
