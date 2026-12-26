-- A short introduction and the student's social accounts (the handle only, not the whole address).
ALTER TABLE user_profiles ADD COLUMN bio VARCHAR(300) NULL;
ALTER TABLE user_profiles ADD COLUMN facebook VARCHAR(60) NULL;
ALTER TABLE user_profiles ADD COLUMN instagram VARCHAR(60) NULL;
ALTER TABLE user_profiles ADD COLUMN tiktok VARCHAR(60) NULL;
ALTER TABLE user_profiles ADD COLUMN threads VARCHAR(60) NULL;
-- Who may see the basic details. Nothing shows them to others yet, so the safe choice is the default.
ALTER TABLE user_profiles ADD COLUMN visibility VARCHAR(10) NOT NULL DEFAULT 'PRIVATE';

-- The profile picture, already shrunk by the browser, kept as a data address.
CREATE TABLE user_avatars (
    user_id BIGINT     NOT NULL,
    image   MEDIUMTEXT NOT NULL,
    PRIMARY KEY (user_id),
    CONSTRAINT fk_avatar_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- A name to sign in with besides the email address. The service makes one for every new account;
-- accounts that already exist get "user" and their id.
ALTER TABLE users ADD COLUMN username VARCHAR(30) NULL;
UPDATE users SET username = CONCAT('user', id);
ALTER TABLE users ADD CONSTRAINT uk_users_username UNIQUE (username);
-- When the owner last chose a name; the next change is allowed three months later.
ALTER TABLE users ADD COLUMN username_changed_at TIMESTAMP NULL;
-- The password before the current one, so it cannot be taken again.
ALTER TABLE users ADD COLUMN previous_password_hash VARCHAR(255) NULL;
-- ACTIVE, SUSPENDED (until a time) or LOCKED (until an administrator opens it).
ALTER TABLE users ADD COLUMN status VARCHAR(10) NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE users ADD COLUMN suspended_until TIMESTAMP NULL;
ALTER TABLE users ADD COLUMN status_reason VARCHAR(300) NULL;
ALTER TABLE users ADD COLUMN status_changed_at TIMESTAMP NULL;
ALTER TABLE users ADD COLUMN status_changed_by BIGINT NULL;
-- When the terms of use were agreed to at sign-up.
ALTER TABLE users ADD COLUMN terms_accepted_at TIMESTAMP NULL;
