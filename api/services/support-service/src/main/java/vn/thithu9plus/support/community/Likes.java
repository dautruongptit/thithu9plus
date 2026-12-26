package vn.thithu9plus.support.community;

import org.springframework.jdbc.core.simple.JdbcClient;

final class Likes {

    private Likes() {
    }

    /** Sets or clears a like; true when that changed something. */
    static boolean set(JdbcClient jdbc, String type, long id, long userId, boolean on) {
        boolean had = jdbc.sql("SELECT COUNT(*) FROM community_likes WHERE target_type = ? AND target_id = ? AND user_id = ?")
                .params(type, id, userId).query(Long.class).single() > 0;
        if (had == on) {
            return false;
        }
        if (on) {
            jdbc.sql("INSERT INTO community_likes (target_type, target_id, user_id, created_at) VALUES (?, ?, ?, ?)")
                    .params(type, id, userId, Db.now()).update();
        } else {
            jdbc.sql("DELETE FROM community_likes WHERE target_type = ? AND target_id = ? AND user_id = ?")
                    .params(type, id, userId).update();
        }
        return true;
    }
}
