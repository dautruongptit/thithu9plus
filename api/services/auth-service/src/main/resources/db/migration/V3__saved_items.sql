-- Documents and schools a student bookmarked. They live in other services, so there is no foreign key.
CREATE TABLE saved_items (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    user_id    BIGINT      NOT NULL,
    kind       VARCHAR(20) NOT NULL,
    item_key   VARCHAR(20) NOT NULL,
    created_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_saved_item (user_id, kind, item_key),
    CONSTRAINT fk_saved_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
