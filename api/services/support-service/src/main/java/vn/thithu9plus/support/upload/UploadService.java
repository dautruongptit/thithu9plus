package vn.thithu9plus.support.upload;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import vn.thithu9plus.common.exception.BusinessException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

/**
 * Stores uploaded images on a filesystem volume (paths saved in DB, bytes are not).
 */
@Service
public class UploadService {

    private final Path dir;

    public UploadService(@Value("${app.upload.dir:uploads}") String dir) {
        this.dir = Paths.get(dir).toAbsolutePath().normalize();
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(400, "EMPTY_FILE", "Tệp rỗng");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new BusinessException(400, "NOT_IMAGE", "Chỉ chấp nhận tệp ảnh");
        }
        try {
            Files.createDirectories(dir);
            String name = UUID.randomUUID().toString().replace("-", "") + extension(file.getOriginalFilename());
            Path target = dir.resolve(name).normalize();
            if (!target.startsWith(dir)) {
                throw new BusinessException(400, "INVALID_PATH", "Đường dẫn tệp không hợp lệ");
            }
            file.transferTo(target);
            return name;
        } catch (IOException e) {
            throw new BusinessException(500, "UPLOAD_FAILED", "Lưu ảnh thất bại");
        }
    }

    private static String extension(String original) {
        if (original == null) {
            return "";
        }
        int dot = original.lastIndexOf('.');
        if (dot < 0 || dot == original.length() - 1) {
            return "";
        }
        String ext = original.substring(dot).toLowerCase();
        return ext.matches("\\.[a-z0-9]{1,5}") ? ext : "";
    }
}
