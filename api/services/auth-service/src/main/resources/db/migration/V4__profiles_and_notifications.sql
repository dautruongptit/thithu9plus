-- Optional details a student fills in; kept apart from users so sign-in is untouched.
CREATE TABLE user_profiles (
    user_id    BIGINT      NOT NULL,
    phone      VARCHAR(20) NULL,
    birth_day  VARCHAR(5)  NULL,            -- dd/MM
    birth_year INT         NULL,
    language   VARCHAR(5)  NOT NULL DEFAULT 'vi',
    PRIMARY KEY (user_id),
    CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Notices. user_id NULL means the notice is for everyone.
CREATE TABLE notifications (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    user_id    BIGINT       NULL,
    message    VARCHAR(255) NOT NULL,
    link       VARCHAR(255) NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    KEY idx_notification_user (user_id, created_at),
    CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- When each student last pressed "mark as read".
CREATE TABLE notification_reads (
    user_id BIGINT       NOT NULL,
    read_at TIMESTAMP(6) NOT NULL,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_read_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- Browsers each account has signed in from.
CREATE TABLE user_devices (
    user_id BIGINT       NOT NULL,
    device  VARCHAR(100) NOT NULL,
    PRIMARY KEY (user_id, device),
    CONSTRAINT fk_device_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

INSERT INTO notifications (user_id, message, link) VALUES
    (NULL, 'Mục Thi thử có thêm bộ đề demo cho 5 môn', '/thi-thu'),
    (NULL, 'Kho tài liệu đã có bộ lọc và trang xem chi tiết', '/tai-lieu');
