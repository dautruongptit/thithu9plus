package vn.thithu9plus.document.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import vn.thithu9plus.common.exception.BusinessException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.UUID;

/**
 * Stores PDF documents on a filesystem volume; DB keeps only the relative path.
 */
@Component
public class PdfStorage {

    private final Path dir;

    public PdfStorage(@Value("${app.document.dir:documents}") String dir) {
        this.dir = Paths.get(dir).toAbsolutePath().normalize();
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(400, "EMPTY_FILE", "Tệp rỗng");
        }
        String contentType = file.getContentType();
        boolean pdfByType = "application/pdf".equalsIgnoreCase(contentType);
        boolean pdfByName = file.getOriginalFilename() != null
                && file.getOriginalFilename().toLowerCase().endsWith(".pdf");
        if (!pdfByType && !pdfByName) {
            throw new BusinessException(400, "NOT_PDF", "Chỉ chấp nhận tệp PDF");
        }
        try {
            Files.createDirectories(dir);
            String name = UUID.randomUUID().toString().replace("-", "") + ".pdf";
            Path target = dir.resolve(name).normalize();
            if (!target.startsWith(dir)) {
                throw new BusinessException(400, "INVALID_PATH", "Đường dẫn tệp không hợp lệ");
            }
            file.transferTo(target);
            return name;
        } catch (IOException e) {
            throw new BusinessException(500, "UPLOAD_FAILED", "Lưu tài liệu thất bại");
        }
    }

    /**
     * Writes a bundled file under a fixed name unless identical content is already there.
     * Goes through a temporary file so a reader never sees a half-written PDF.
     *
     * @return true when the file was (re)written
     */
    public boolean writeIfChanged(String name, byte[] content) throws IOException {
        Path target = resolve(name);
        if (!target.startsWith(dir)) {
            throw new IOException("Path outside the document directory: " + name);
        }
        if (Files.isRegularFile(target) && Files.size(target) == content.length
                && Arrays.equals(Files.readAllBytes(target), content)) {
            return false;
        }
        Files.createDirectories(dir);
        Path tmp = Files.createTempFile(dir, name, ".tmp");
        try {
            Files.write(tmp, content);
            Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(tmp);
        }
        return true;
    }

    public Path resolve(String filename) {
        return dir.resolve(filename).normalize();
    }

    public void delete(String filename) {
        try {
            Files.deleteIfExists(resolve(filename));
        } catch (IOException ignored) {
            // best-effort cleanup
        }
    }
}
