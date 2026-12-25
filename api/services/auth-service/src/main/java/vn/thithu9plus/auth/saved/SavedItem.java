package vn.thithu9plus.auth.saved;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A document (by id) or a school (by code) that a student bookmarked. */
@Entity
@Table(name = "saved_items")
public class SavedItem {

    public enum Kind { DOCUMENT, SCHOOL }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Kind kind;

    @Column(name = "item_key", nullable = false, length = 20)
    private String itemKey;

    protected SavedItem() {
    }

    public SavedItem(Long userId, Kind kind, String itemKey) {
        this.userId = userId;
        this.kind = kind;
        this.itemKey = itemKey;
    }

    public Kind getKind() { return kind; }
    public String getItemKey() { return itemKey; }
}
