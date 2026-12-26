package vn.thithu9plus.exam.migration;

import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;
import org.springframework.stereotype.Component;

/** The first real exam papers. Spring Boot hands this bean to Flyway together with the SQL files. */
@Component
public class V7__LoadExamPapers extends BaseJavaMigration {

    public static final String FILE = "data/papers/2026-12-26.json";

    @Override
    public void migrate(Context context) throws Exception {
        PaperBatch.load(context.getConnection(), FILE);
    }
}
