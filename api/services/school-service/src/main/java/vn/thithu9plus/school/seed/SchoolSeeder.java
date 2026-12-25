package vn.thithu9plus.school.seed;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.domain.SchoolMajor;
import vn.thithu9plus.school.repository.RetiredSchoolCodeRepository;
import vn.thithu9plus.school.repository.SchoolRepository;

import java.math.BigDecimal;

/**
 * Seeds illustrative schools + majors on startup when {@code SEED_ON_START=true}
 * (property {@code app.seed.on-start}). Idempotent: a school already present
 * (matched by code) is left untouched, and one an admin deleted or renamed is not
 * brought back, so re-running inserts nothing new. Never
 * fails application start-up — errors are logged and the next school is attempted.
 */
@Component
public class SchoolSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SchoolSeeder.class);

    private final SchoolRepository repository;
    private final RetiredSchoolCodeRepository retiredCodes;

    @Value("${app.seed.on-start:false}")
    private boolean enabled;

    public SchoolSeeder(SchoolRepository repository, RetiredSchoolCodeRepository retiredCodes) {
        this.repository = repository;
        this.retiredCodes = retiredCodes;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled) {
            log.debug("School seeding disabled (set SEED_ON_START=true to enable)");
            return;
        }
        int created = 0;
        for (SchoolSeedData.SeedSchool s : SchoolSeedData.ALL) {
            try {
                if (repository.findByCode(s.code()).isPresent() || retiredCodes.existsById(s.code())) {
                    continue;
                }
                School school = new School();
                school.setCode(s.code());
                school.setName(s.name());
                school.setType(s.type());
                school.setRegion(s.region());
                school.setAddress(s.address());
                school.setWebsite(s.website());
                int pos = 0;
                for (SchoolSeedData.SeedMajor m : s.majors()) {
                    SchoolMajor major = new SchoolMajor();
                    major.setCode(m.code());
                    major.setName(m.name());
                    major.setCombos(m.combos());
                    major.setMethod(m.method());
                    major.setScore2024(m.s2024() == null ? null : BigDecimal.valueOf(m.s2024()));
                    major.setScore2025(m.s2025() == null ? null : BigDecimal.valueOf(m.s2025()));
                    major.setPosition(pos++);
                    school.addMajor(major);
                }
                repository.save(school);
                created++;
            } catch (Exception e) {
                log.error("Could not seed school {}: {}", s.code(), e.getMessage());
            }
        }
        log.info("School seeding done: {} new school(s), {} already present or removed by an admin",
                created, SchoolSeedData.ALL.size() - created);
    }
}
