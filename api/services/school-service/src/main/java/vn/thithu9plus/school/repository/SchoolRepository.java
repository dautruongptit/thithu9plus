package vn.thithu9plus.school.repository;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;
import vn.thithu9plus.common.util.Json;
import vn.thithu9plus.school.dto.SchoolRequest;
import vn.thithu9plus.school.dto.SchoolResponse;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class SchoolRepository {

    private final JdbcClient db;

    public SchoolRepository(JdbcClient db) {
        this.db = db;
    }

    public long insert(SchoolRequest req) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        db.sql("INSERT INTO schools (code, name, region, scores_json, tuition, employment_rate, rating, review, description) "
                        + "VALUES (:code, :name, :region, :scores, :tuition, :emp, :rating, :review, :description)")
                .param("code", req.code())
                .param("name", req.name())
                .param("region", req.region())
                .param("scores", req.scores() == null ? null : Json.stringify(req.scores()))
                .param("tuition", req.tuition())
                .param("emp", req.employmentRate())
                .param("rating", req.rating())
                .param("review", req.review())
                .param("description", req.description())
                .update(keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("No generated id for school");
        }
        return key.longValue();
    }

    public int update(long id, SchoolRequest req) {
        return db.sql("UPDATE schools SET code = :code, name = :name, region = :region, scores_json = :scores, "
                        + "tuition = :tuition, employment_rate = :emp, rating = :rating, review = :review, description = :description "
                        + "WHERE id = :id")
                .param("code", req.code())
                .param("name", req.name())
                .param("region", req.region())
                .param("scores", req.scores() == null ? null : Json.stringify(req.scores()))
                .param("tuition", req.tuition())
                .param("emp", req.employmentRate())
                .param("rating", req.rating())
                .param("review", req.review())
                .param("description", req.description())
                .param("id", id)
                .update();
    }

    public Optional<SchoolResponse> findById(long id) {
        return db.sql(baseSelect() + " WHERE id = :id")
                .param("id", id)
                .query(this::map)
                .optional();
    }

    public List<SchoolResponse> findByIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return db.sql(baseSelect() + " WHERE id IN (:ids) ORDER BY id")
                .param("ids", ids)
                .query(this::map)
                .list();
    }

    public List<SchoolResponse> list(String region, String keyword) {
        StringBuilder sql = new StringBuilder(baseSelect() + " WHERE 1 = 1");
        boolean hasRegion = region != null && !region.isBlank();
        boolean hasKeyword = keyword != null && !keyword.isBlank();
        if (hasRegion) {
            sql.append(" AND region = :region");
        }
        if (hasKeyword) {
            sql.append(" AND (name LIKE :kw OR code LIKE :kw)");
        }
        sql.append(" ORDER BY name");

        JdbcClient.StatementSpec spec = db.sql(sql.toString());
        if (hasRegion) {
            spec = spec.param("region", region);
        }
        if (hasKeyword) {
            spec = spec.param("kw", "%" + keyword + "%");
        }
        return spec.query(this::map).list();
    }

    public int delete(long id) {
        return db.sql("DELETE FROM schools WHERE id = :id").param("id", id).update();
    }

    private String baseSelect() {
        return "SELECT id, code, name, region, scores_json, tuition, employment_rate, rating, review, description FROM schools";
    }

    private SchoolResponse map(ResultSet rs, int n) throws SQLException {
        String scoresJson = rs.getString("scores_json");
        List<Double> scores = (scoresJson == null || scoresJson.isBlank())
                ? List.of()
                : List.of(Json.parse(scoresJson, Double[].class));
        Object emp = rs.getObject("employment_rate");
        Object rating = rs.getObject("rating");
        return new SchoolResponse(
                rs.getLong("id"),
                rs.getString("code"),
                rs.getString("name"),
                rs.getString("region"),
                scores,
                rs.getString("tuition"),
                emp == null ? null : ((Number) emp).intValue(),
                rating == null ? null : ((Number) rating).doubleValue(),
                rs.getString("review"),
                rs.getString("description"));
    }
}
