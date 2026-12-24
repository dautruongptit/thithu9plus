package vn.thithu9plus.question.seed;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.Arrays;
import java.util.Comparator;

/**
 * Loads question-bank seed data on startup when {@code SEED_ON_START=true}
 * (property {@code app.seed.on-start}).
 *
 * <p>Reads every JSON file matched by {@code app.seed.location}
 * (default {@code classpath*:data/seed/*.json}), each describing one subject,
 * and hands it to {@link SeedLoader} for an idempotent upsert. Running again with
 * the same data inserts nothing new. The seeder never fails application start-up:
 * errors are logged and the next file is attempted.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final SeedLoader loader;
    private final ObjectMapper objectMapper;

    @Value("${app.seed.on-start:false}")
    private boolean enabled;

    @Value("${app.seed.location:classpath*:data/seed/*.json}")
    private String location;

    public DataSeeder(SeedLoader loader, ObjectMapper objectMapper) {
        this.loader = loader;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(String... args) {
        if (!enabled) {
            log.debug("Data seeding disabled (set SEED_ON_START=true to enable)");
            return;
        }

        Resource[] resources;
        try {
            resources = new PathMatchingResourcePatternResolver().getResources(location);
        } catch (Exception e) {
            log.error("Could not resolve seed location '{}': {}", location, e.getMessage());
            return;
        }

        if (resources.length == 0) {
            log.warn("Data seeding enabled but no files matched '{}'", location);
            return;
        }

        // Deterministic order (01-*.json, 02-*.json, ...).
        Arrays.sort(resources, Comparator.comparing(r -> {
            String name = r.getFilename();
            return name == null ? "" : name;
        }));

        int files = 0;
        int subjects = 0;
        int totalInserted = 0;
        int totalSkipped = 0;
        for (Resource resource : resources) {
            String filename = resource.getFilename();
            try (InputStream in = resource.getInputStream()) {
                SeedData.Subject subject = objectMapper.readValue(in, SeedData.Subject.class);
                if (subject == null || subject.code() == null || subject.code().isBlank()) {
                    log.warn("Skipping seed file '{}': missing subject code", filename);
                    continue;
                }
                SeedLoader.Stats stats = loader.loadSubject(subject);
                files++;
                subjects++;
                totalInserted += stats.questionsInserted();
                totalSkipped += stats.questionsSkipped();
            } catch (Exception e) {
                log.error("Failed to seed from '{}': {}", filename, e.getMessage(), e);
            }
        }

        log.info("Data seeding complete: files={}, subjects={}, questions inserted={}, skipped(existing)={}",
                files, subjects, totalInserted, totalSkipped);
    }
}
