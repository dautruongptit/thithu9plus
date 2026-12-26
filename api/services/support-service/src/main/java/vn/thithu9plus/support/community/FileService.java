package vn.thithu9plus.support.community;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Pictures and documents of posts and answers: bytes on the uploads volume, the rest in the database. */
@Service
public class FileService {

    static final int MAX_PER_ITEM = 3;
    private static final int MAX_IMAGE = 1536 * 1024; // the site shrinks pictures well below this
    private static final int MAX_DOCUMENT = 700 * 1024;
    private static final int MAX_PER_DAY = 60;
    private static final Logger log = LoggerFactory.getLogger(FileService.class);
    private static final String DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    public record Download(byte[] bytes, String name, String type) {
    }

    private record Stored(long id, long ownerId, String targetType, Long targetId, String name, String type, String storedAs) {
    }

    static final String MESSAGE = "MESSAGE";

    private final JdbcClient jdbc;
    private final Path dir;
    private final Blocks blocks;

    public FileService(JdbcClient jdbc, Blocks blocks, @Value("${app.upload.dir:uploads}") String uploads) {
        this.blocks = blocks;
        this.jdbc = jdbc;
        this.dir = Paths.get(uploads, "community").toAbsolutePath().normalize();
    }

    static Views.FileView view(long id, String name, String type, long size) {
        return new Views.FileView(String.valueOf(id), name, type, size, "/api/support/community/files/" + id);
    }

    public Views.FileView upload(long ownerId, String name, String data) {
        int comma = data == null ? -1 : data.indexOf(";base64,");
        if (comma < 0 || !data.startsWith("data:")) {
            throw new BusinessException(400, "INVALID_FILE", "Tệp không hợp lệ");
        }
        String type = data.substring("data:".length(), comma);
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(data.substring(comma + ";base64,".length()));
        } catch (IllegalArgumentException e) {
            throw new BusinessException(400, "INVALID_FILE", "Tệp không hợp lệ");
        }
        if (!looksLike(type, bytes)) {
            throw new BusinessException(400, "INVALID_FILE", "Chỉ nhận ảnh JPG, PNG, WEBP hoặc tài liệu PDF, DOCX, TXT");
        }
        if (bytes.length > (type.startsWith("image/") ? MAX_IMAGE : MAX_DOCUMENT)) {
            throw new BusinessException(400, "FILE_TOO_LARGE", "Tệp quá lớn");
        }
        long today = jdbc.sql("SELECT COUNT(*) FROM community_files WHERE owner_id = ? AND created_at > ?")
                .params(ownerId, Db.at(Instant.now().minus(Duration.ofDays(1)))).query(Long.class).single();
        if (today >= MAX_PER_DAY) {
            throw new BusinessException(429, "TOO_MANY_FILES", "Bạn đã gửi quá nhiều tệp trong hôm nay");
        }
        forgetUnused();
        String storedAs = UUID.randomUUID().toString().replace("-", "");
        try {
            Files.createDirectories(dir);
            Files.write(dir.resolve(storedAs), bytes);
        } catch (IOException e) {
            log.error("Could not store an upload", e);
            throw new BusinessException(500, "UPLOAD_FAILED", "Lưu tệp thất bại");
        }
        String shown = cleanName(name);
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        jdbc.sql("""
                        INSERT INTO community_files (owner_id, name, content_type, size_bytes, stored_as, created_at)
                        VALUES (?, ?, ?, ?, ?, ?)""")
                .params(ownerId, shown, type, bytes.length, storedAs, Db.now())
                .update(key, "id");
        return view(key.getKey().longValue(), shown, type, bytes.length);
    }

    private static String cleanName(String name) {
        String clean = name == null ? "" : name.replaceAll("[\\p{Cntrl}/\\\\]", "").strip();
        if (clean.isEmpty()) {
            return "tep-dinh-kem";
        }
        return clean.length() <= 200 ? clean : clean.substring(clean.length() - 200);
    }

    /** The first bytes must agree with the declared type. */
    private static boolean looksLike(String type, byte[] b) {
        return switch (type) {
            case "image/jpeg" -> starts(b, 0, 0xFF, 0xD8, 0xFF);
            case "image/png" -> starts(b, 0, 0x89, 'P', 'N', 'G');
            case "image/webp" -> starts(b, 0, 'R', 'I', 'F', 'F') && starts(b, 8, 'W', 'E', 'B', 'P');
            case "application/pdf" -> starts(b, 0, '%', 'P', 'D', 'F');
            case DOCX -> starts(b, 0, 'P', 'K', 3, 4);
            case "text/plain" -> {
                for (byte value : b) {
                    if (value == 0) {
                        yield false;
                    }
                }
                yield b.length > 0;
            }
            default -> false;
        };
    }

    private static boolean starts(byte[] b, int from, int... expected) {
        if (b.length < from + expected.length) {
            return false;
        }
        for (int i = 0; i < expected.length; i++) {
            if ((b[from + i] & 0xFF) != expected[i]) {
                return false;
            }
        }
        return true;
    }

    /** Uploads that never became part of a post are removed after a day, a few at a time. */
    private void forgetUnused() {
        remove(jdbc.sql(SELECT + " WHERE target_type IS NULL AND created_at < ? LIMIT 20")
                .param(Db.at(Instant.now().minus(Duration.ofDays(1)))).query(FileService::stored).list());
    }

    private static final String SELECT = "SELECT id, owner_id, target_type, target_id, name, content_type, stored_as FROM community_files";

    private static Stored stored(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        return new Stored(rs.getLong("id"), rs.getLong("owner_id"), rs.getString("target_type"), Db.id(rs, "target_id"),
                rs.getString("name"), rs.getString("content_type"), rs.getString("stored_as"));
    }

    private void remove(List<Stored> files) {
        for (Stored file : files) {
            jdbc.sql("DELETE FROM community_files WHERE id = ?").param(file.id()).update();
            try {
                Files.deleteIfExists(dir.resolve(file.storedAs()));
            } catch (IOException e) {
                log.warn("Could not delete upload {}", file.id(), e);
            }
        }
    }

    /**
     * Makes these exactly the files of the post or answer. Each must have been uploaded by its author
     * and not belong to anything else; the ones left out are deleted.
     */
    @Transactional
    public void attach(long ownerId, String targetType, long targetId, List<Long> ids) {
        List<Long> wanted = ids == null ? List.of() : ids.stream().distinct().toList();
        if (wanted.size() > MAX_PER_ITEM) {
            throw new BusinessException(400, "TOO_MANY_FILES", "Tối đa " + MAX_PER_ITEM + " tệp đính kèm");
        }
        List<Stored> current = jdbc.sql(SELECT + " WHERE target_type = ? AND target_id = ?")
                .params(targetType, targetId).query(FileService::stored).list();
        for (Long id : wanted) {
            int updated = jdbc.sql("""
                            UPDATE community_files SET target_type = ?, target_id = ?
                            WHERE id = ? AND owner_id = ? AND (target_type IS NULL OR (target_type = ? AND target_id = ?))""")
                    .params(targetType, targetId, id, ownerId, targetType, targetId).update();
            if (updated == 0) {
                throw new BusinessException(400, "UNKNOWN_FILE", "Tệp đính kèm không còn, hãy chọn lại");
            }
        }
        remove(current.stream().filter(f -> !wanted.contains(f.id())).toList());
    }

    /** The files of several posts or answers at once. */
    public Map<Long, List<Views.FileView>> forTargets(String targetType, Collection<Long> targetIds) {
        Map<Long, List<Views.FileView>> found = new HashMap<>();
        if (targetIds.isEmpty()) {
            return found;
        }
        jdbc.sql("""
                        SELECT id, target_id, name, content_type, size_bytes FROM community_files
                        WHERE target_type = :type AND target_id IN (:ids) ORDER BY id""")
                .param("type", targetType).param("ids", targetIds)
                .query(rs -> {
                    found.computeIfAbsent(rs.getLong("target_id"), k -> new ArrayList<>()).add(view(rs.getLong("id"),
                            rs.getString("name"), rs.getString("content_type"), rs.getLong("size_bytes")));
                });
        return found;
    }

    /**
     * Hidden and deleted posts keep their files from everyone but the owner and administrators. The
     * picture of a message is for the two members of the conversation only, administrators included.
     */
    public Download open(long userId, boolean admin, long fileId) {
        Stored file = jdbc.sql(SELECT + " WHERE id = ?").param(fileId).query(FileService::stored).optional()
                .filter(f -> f.ownerId() == userId || (MESSAGE.equals(f.targetType()) ? inMyConversation(userId, f)
                        : (admin && f.targetType() != null) || (visible(f) && !blocks.between(userId, f.ownerId()))))
                .orElseThrow(FileService::missing);
        try {
            return new Download(Files.readAllBytes(dir.resolve(file.storedAs())), file.name(), file.type());
        } catch (IOException e) {
            throw missing();
        }
    }

    private boolean inMyConversation(long userId, Stored file) {
        return jdbc.sql("""
                        SELECT COUNT(*) FROM social_messages m JOIN social_conversations c ON c.id = m.conversation_id
                        WHERE m.id = ? AND m.recalled = FALSE AND (c.user_low = ? OR c.user_high = ?)""")
                .params(file.targetId(), userId, userId).query(Long.class).single() > 0;
    }

    private boolean visible(Stored file) {
        if (file.targetType() == null) {
            return false;
        }
        String sql = "POST".equals(file.targetType())
                ? "SELECT COUNT(*) FROM community_posts WHERE id = ? AND status = 'VISIBLE'"
                : """
                SELECT COUNT(*) FROM community_answers a JOIN community_posts p ON p.id = a.post_id
                WHERE a.id = ? AND a.status = 'VISIBLE' AND p.status = 'VISIBLE'""";
        return jdbc.sql(sql).param(file.targetId()).query(Long.class).single() > 0;
    }

    private static BusinessException missing() {
        return new BusinessException(404, "FILE_NOT_FOUND", "Không tìm thấy tệp");
    }
}
