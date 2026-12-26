package vn.thithu9plus.document.seed;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import vn.thithu9plus.document.domain.Document;
import vn.thithu9plus.document.repository.DeletedSeedRepository;
import vn.thithu9plus.document.repository.DocumentRepository;
import vn.thithu9plus.document.storage.PdfStorage;

import java.io.IOException;
import java.util.Optional;

/**
 * Publishes the bundled study PDFs on startup when {@code SEED_ON_START=true}
 * (property {@code app.seed.on-start}).
 *
 * <p>Safe to run on every start: a record is recognised by its fixed stored file
 * name, so nothing is inserted twice and admin uploads are never touched. A file
 * that is missing or differs from the bundled one is written again, unless an admin
 * deleted that document (table {@code deleted_seeds}). The file is
 * written before the record, so a record never points at a file that was not saved.
 * Any failure (for example a read-only volume) is logged and never stops the service.
 */
@Component
public class DocumentSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DocumentSeeder.class);

    private final DocumentRepository repository;
    private final DeletedSeedRepository deletedSeeds;
    private final PdfStorage storage;
    private final boolean enabled;

    public DocumentSeeder(DocumentRepository repository, DeletedSeedRepository deletedSeeds, PdfStorage storage,
                          @Value("${app.seed.on-start:false}") boolean enabled) {
        this.repository = repository;
        this.deletedSeeds = deletedSeeds;
        this.storage = storage;
        this.enabled = enabled;
    }

    @Override
    public void run(String... args) {
        if (!enabled) {
            log.debug("Document seeding disabled (set SEED_ON_START=true to enable)");
            return;
        }
        int created = 0;
        int written = 0;
        int failed = 0;
        int deleted = 0;
        for (int i = DocumentSeedData.ALL.size() - 1; i >= 0; i--) {
            DocumentSeedData.SeedDocument seed = DocumentSeedData.ALL.get(i);
            try {
                if (deletedSeeds.existsById(seed.storedName())) {
                    deleted++;
                    continue;
                }
                byte[] pdf = read(seed);
                if (storage.writeIfChanged(seed.storedName(), pdf)) {
                    written++;
                }
                if (upsert(seed, pdf.length)) {
                    created++;
                }
            } catch (Exception e) {
                failed++;
                log.error("Could not seed document {}: {}", seed.file(), e.toString());
            }
        }
        log.info("Document seeding done: {} new record(s), {} file(s) written, {} failed, {} deleted by an admin, {} bundled",
                created, written, failed, deleted, DocumentSeedData.ALL.size());
    }

    /** @return true when a new record was created. */
    private boolean upsert(DocumentSeedData.SeedDocument seed, long size) {
        Optional<Document> existing = repository.findFirstByFilePath(seed.storedName());
        if (existing.isPresent()) {
            Document doc = existing.get();
            if (doc.getFileSize() != size) {
                repository.updateFileSize(doc.getId(), size);
            }
            return false;
        }
        Document doc = new Document();
        doc.setTitle(seed.title());
        doc.setSubject(seed.subject());
        doc.setTopic(seed.topic());
        doc.setGrade(seed.grade());
        doc.setType(seed.type());
        doc.setTags(seed.tags());
        doc.setDescription(seed.description());
        doc.setFilePath(seed.storedName());
        doc.setFileSize(size);
        repository.save(doc);
        return true;
    }

    private static byte[] read(DocumentSeedData.SeedDocument seed) throws IOException {
        return new ClassPathResource(DocumentSeedData.RESOURCE_DIR + seed.file()).getContentAsByteArray();
    }
}
