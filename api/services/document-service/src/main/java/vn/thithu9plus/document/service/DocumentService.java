package vn.thithu9plus.document.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.document.dto.DocumentResponse;
import vn.thithu9plus.document.repository.DocumentRepository;
import vn.thithu9plus.document.repository.DocumentRepository.DocRow;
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
        return repository.list(subject, keyword);
    }

    @Transactional(readOnly = true)
    public DocumentResponse get(long id) {
        return toResponse(requireRow(id));
    }

    @Transactional
    public DownloadFile download(long id) {
        DocRow row = requireRow(id);
        repository.incrementDownloads(id);
        return new DownloadFile(storage.resolve(row.filePath()), safeName(row.id(), row.title()), row.contentType());
    }

    @Transactional
    public DocumentResponse upload(Long adminId, String title, String subject, String topic,
                                   String description, MultipartFile file) {
        String stored = storage.store(file);
        String contentType = file.getContentType() == null ? "application/pdf" : file.getContentType();
        long id = repository.insert(title, subject, topic, description, stored, file.getSize(), contentType, adminId);
        return get(id);
    }

    @Transactional
    public void delete(long id) {
        DocRow row = requireRow(id);
        repository.delete(id);
        storage.delete(row.filePath());
    }

    private DocRow requireRow(long id) {
        return repository.findRowById(id)
                .orElseThrow(() -> new BusinessException(404, "DOCUMENT_NOT_FOUND", "Không tìm thấy tài liệu"));
    }

    private static DocumentResponse toResponse(DocRow r) {
        return new DocumentResponse(r.id(), r.title(), r.subject(), r.topic(), r.description(),
                r.fileSize(), r.contentType(), r.downloads(), r.createdAt());
    }

    private static String safeName(Long id, String title) {
        String base = title == null ? "document" : title;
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
