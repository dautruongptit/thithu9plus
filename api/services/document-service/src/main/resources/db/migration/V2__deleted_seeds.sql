-- Bundled documents an admin has deleted. The seeder skips them, so they do not come back on restart.
CREATE TABLE deleted_seeds (
    file_path  VARCHAR(255) NOT NULL,
    deleted_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (file_path)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
