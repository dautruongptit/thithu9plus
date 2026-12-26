-- Community Q&A. Members live in auth-service: only their ids are kept here. Times are UTC.

CREATE TABLE community_posts (
    id                 BIGINT      NOT NULL AUTO_INCREMENT,
    author_id          BIGINT      NOT NULL,
    content            TEXT        NOT NULL,
    status             VARCHAR(10) NOT NULL DEFAULT 'VISIBLE',
    is_locked          BOOLEAN     NOT NULL DEFAULT FALSE,
    accepted_answer_id BIGINT      NULL,
    created_at         DATETIME(3) NOT NULL,
    updated_at         DATETIME(3) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_cposts_feed (status, created_at),
    KEY idx_cposts_author (author_id, status, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE community_answers (
    id          BIGINT      NOT NULL AUTO_INCREMENT,
    post_id     BIGINT      NOT NULL,
    author_id   BIGINT      NOT NULL,
    content     TEXT        NOT NULL,
    status      VARCHAR(10) NOT NULL DEFAULT 'VISIBLE',
    verified_by BIGINT      NULL,
    created_at  DATETIME(3) NOT NULL,
    updated_at  DATETIME(3) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_canswers_post (post_id, status),
    KEY idx_canswers_author (author_id, status, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE community_comments (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    answer_id  BIGINT       NOT NULL,
    author_id  BIGINT       NOT NULL,
    parent_id  BIGINT       NULL,
    content    VARCHAR(600) NOT NULL,
    status     VARCHAR(10)  NOT NULL DEFAULT 'VISIBLE',
    created_at DATETIME(3)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_ccomments_answer (answer_id, status)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- target_type: POST, ANSWER or COMMENT
CREATE TABLE community_likes (
    target_type VARCHAR(8)  NOT NULL,
    target_id   BIGINT      NOT NULL,
    user_id     BIGINT      NOT NULL,
    created_at  DATETIME(3) NOT NULL,
    PRIMARY KEY (target_type, target_id, user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE community_saves (
    user_id    BIGINT      NOT NULL,
    post_id    BIGINT      NOT NULL,
    created_at DATETIME(3) NOT NULL,
    PRIMARY KEY (user_id, post_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- one view per member per post
CREATE TABLE community_views (
    post_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    PRIMARY KEY (post_id, user_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- the bytes are on the uploads volume; target_type is null until the post or answer is saved
CREATE TABLE community_files (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    owner_id     BIGINT       NOT NULL,
    target_type  VARCHAR(8)   NULL,
    target_id    BIGINT       NULL,
    name         VARCHAR(200) NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    size_bytes   INT          NOT NULL,
    stored_as    VARCHAR(40)  NOT NULL,
    created_at   DATETIME(3)  NOT NULL,
    PRIMARY KEY (id),
    KEY idx_cfiles_target (target_type, target_id),
    KEY idx_cfiles_owner (owner_id, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE community_reports (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    target_type  VARCHAR(8)   NOT NULL,
    target_id    BIGINT       NOT NULL,
    reporter_id  BIGINT       NOT NULL,
    reason       VARCHAR(100) NOT NULL,
    description  VARCHAR(500) NOT NULL DEFAULT '',
    status       VARCHAR(10)  NOT NULL DEFAULT 'OPEN',
    moderator_id BIGINT       NULL,
    created_at   DATETIME(3)  NOT NULL,
    resolved_at  DATETIME(3)  NULL,
    PRIMARY KEY (id),
    KEY idx_creports_status (status, created_at),
    KEY idx_creports_target (target_type, target_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE community_mod_log (
    id           BIGINT      NOT NULL AUTO_INCREMENT,
    moderator_id BIGINT      NOT NULL,
    action       VARCHAR(10) NOT NULL,
    target_type  VARCHAR(8)  NOT NULL,
    target_id    BIGINT      NOT NULL,
    created_at   DATETIME(3) NOT NULL,
    PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE community_notices (
    id         BIGINT      NOT NULL AUTO_INCREMENT,
    user_id    BIGINT      NOT NULL,
    actor_id   BIGINT      NULL,
    type       VARCHAR(20) NOT NULL,
    post_id    BIGINT      NULL,
    unread     BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at DATETIME(3) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_cnotices_user (user_id, created_at)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
