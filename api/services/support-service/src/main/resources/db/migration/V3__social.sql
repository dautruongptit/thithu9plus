-- Friends, blocking, privacy choices and private messages. Members live in auth-service: only their
-- ids are kept here. Times are UTC. A pair of members is always stored lower id first.

CREATE TABLE social_friendships (
    user_low     BIGINT      NOT NULL,
    user_high    BIGINT      NOT NULL,
    requester_id BIGINT      NOT NULL,
    status       VARCHAR(8)  NOT NULL,
    created_at   DATETIME(3) NOT NULL,
    updated_at   DATETIME(3) NOT NULL,
    PRIMARY KEY (user_low, user_high),
    KEY idx_sfriends_high (user_high)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE social_blocks (
    blocker_id BIGINT      NOT NULL,
    blocked_id BIGINT      NOT NULL,
    created_at DATETIME(3) NOT NULL,
    PRIMARY KEY (blocker_id, blocked_id),
    KEY idx_sblocks_blocked (blocked_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE social_settings (
    user_id         BIGINT      NOT NULL,
    friend_list     VARCHAR(10) NOT NULL,
    friend_requests VARCHAR(20) NOT NULL,
    suggest         BOOLEAN     NOT NULL,
    PRIMARY KEY (user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE social_conversations (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    user_low   BIGINT      NOT NULL,
    user_high  BIGINT      NOT NULL,
    created_at DATETIME(3) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sconv_pair (user_low, user_high),
    KEY idx_sconv_high (user_high)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- what one member did with a conversation; the other member never sees it, except how far they read
CREATE TABLE social_conversation_states (
    conversation_id BIGINT  NOT NULL,
    user_id         BIGINT  NOT NULL,
    pinned          BOOLEAN NOT NULL DEFAULT FALSE,
    marked_unread   BOOLEAN NOT NULL DEFAULT FALSE,
    read_id         BIGINT  NOT NULL DEFAULT 0,
    hidden_id       BIGINT  NOT NULL DEFAULT 0,
    PRIMARY KEY (conversation_id, user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- the picture of a message is a row of community_files with target_type MESSAGE
CREATE TABLE social_messages (
    id              BIGINT        NOT NULL AUTO_INCREMENT,
    conversation_id BIGINT        NOT NULL,
    sender_id       BIGINT        NOT NULL,
    content         VARCHAR(2000) NOT NULL,
    post_id         BIGINT        NULL,
    reply_to_id     BIGINT        NULL,
    recalled        BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      DATETIME(3)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_smessages_conversation (conversation_id, id),
    KEY idx_smessages_sender (sender_id, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- "delete for me"
CREATE TABLE social_deleted_messages (
    message_id BIGINT NOT NULL,
    user_id    BIGINT NOT NULL,
    PRIMARY KEY (message_id, user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- one line per friend request or newly started conversation, to slow down anyone sending many
CREATE TABLE social_attempts (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    user_id    BIGINT      NOT NULL,
    kind       VARCHAR(8)  NOT NULL,
    created_at DATETIME(3) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_sattempts (user_id, kind, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

ALTER TABLE community_notices ADD COLUMN conversation_id BIGINT NULL;
