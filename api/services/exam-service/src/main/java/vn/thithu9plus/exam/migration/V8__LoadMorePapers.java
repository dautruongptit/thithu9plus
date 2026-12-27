package vn.thithu9plus.exam.migration;

import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;
import org.springframework.stereotype.Component;

/** The second batch of official papers (2024-2026). Every answer in it is taken from the Ministry's keys. */
@Component
public class V8__LoadMorePapers extends BaseJavaMigration {

    public static final String FILE = "data/papers/2026-12-27.json";

    @Override
    public void migrate(Context context) throws Exception {
        PaperBatch.load(context.getConnection(), FILE);
    }
}
