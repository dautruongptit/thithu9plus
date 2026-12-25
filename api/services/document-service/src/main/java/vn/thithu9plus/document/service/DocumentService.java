package vn.thithu9plus.document.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.document.domain.Document;
import vn.thithu9plus.document.dto.DocumentResponse;
import vn.thithu9plus.document.repository.DocumentRepository;
import vn.thithu9plus.document.storage.PdfStorage;

import java.util.List;

@Service
public class DocumentService {

    private final DocumentRepository repository;
    private final PdfStorage storage;

    public DocumentService(DocumentRepository repository, PdfStorage storage) {
        this.repository = repository;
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
        String stored = storage.store(file);
        String contentType = file.getContentType() == null ? "application/pdf" : file.getContentType();

        Document doc = new Document();
        doc.setTitle(title);
        doc.setSubject(subject);
        doc.setTopic(topic);
        doc.setDescription(description);
        doc.setFilePath(stored);
        doc.setFileSize(file.getSize());
        doc.setContentType(contentType);
        doc.setUploadedBy(adminId);

        return toResponse(repository.save(doc));
    }

    @Transactional
    public void delete(long id) {
        Document doc = require(id);
        repository.delete(doc);
        storage.delete(doc.getFilePath());
    }

    private Document require(long id) {
        return repository.findById(id)
                .orElseThrow(() -> new BusinessException(404, "DOCUMENT_NOT_FOUND", "Không tìm thấy tài liệu"));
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
