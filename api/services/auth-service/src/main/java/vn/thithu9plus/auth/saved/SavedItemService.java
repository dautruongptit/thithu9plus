package vn.thithu9plus.auth.saved;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import vn.thithu9plus.auth.saved.SavedItem.Kind;
import vn.thithu9plus.common.exception.BusinessException;

import java.util.List;
import java.util.Locale;

@Service
public class SavedItemService {

    static final int LIMIT = 500;

    private final SavedItemRepository items;

    public SavedItemService(SavedItemRepository items) {
        this.items = items;
    }

    public SavedItemsResponse list(long userId) {
        List<SavedItem> all = items.findByUserIdOrderByIdDesc(userId);
        return new SavedItemsResponse(
                keys(all, Kind.DOCUMENT).stream().map(Long::valueOf).toList(),
                keys(all, Kind.SCHOOL));
    }

    /** Saving twice is not an error, also when two tabs do it at the same moment. */
    public void save(long userId, String kindName, String rawKey) {
        Kind kind = kind(kindName);
        String key = key(kind, rawKey);
        if (items.existsByUserIdAndKindAndItemKey(userId, kind, key)) {
            return;
        }
        if (items.countByUserId(userId) >= LIMIT) {
            throw new BusinessException(400, "SAVED_LIMIT", "Bạn đã lưu tối đa " + LIMIT + " mục. Hãy bỏ lưu bớt.");
        }
        try {
            items.save(new SavedItem(userId, kind, key));
        } catch (DataIntegrityViolationException e) {
            if (!items.existsByUserIdAndKindAndItemKey(userId, kind, key)) {
                throw e;
            }
        }
    }

    public void remove(long userId, String kindName, String rawKey) {
        Kind kind = kind(kindName);
        items.remove(userId, kind, key(kind, rawKey));
    }

    private static List<String> keys(List<SavedItem> all, Kind kind) {
        return all.stream().filter(i -> i.getKind() == kind).map(SavedItem::getItemKey).toList();
    }

    private static Kind kind(String name) {
        return switch (name) {
            case "documents" -> Kind.DOCUMENT;
            case "schools" -> Kind.SCHOOL;
            default -> throw new BusinessException(404, "NOT_FOUND", "Không có loại mục này");
        };
    }

    /** Document ids are numbers; school codes follow the rule of school-service. */
    private static String key(Kind kind, String raw) {
        String key = raw.toUpperCase(Locale.ROOT);
        if (!key.matches(kind == Kind.DOCUMENT ? "[1-9]\\d{0,17}" : "[A-Z0-9][A-Z0-9-]{0,19}")) {
            throw new BusinessException(400, "INVALID_ITEM", "Mục cần lưu không hợp lệ");
        }
        return key;
    }
}
