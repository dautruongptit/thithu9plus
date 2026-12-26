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
import java.util.Optional;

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
                Optional<School> present = repository.findByCode(s.code());
                if (present.isPresent()) {
                    addSampleFigures(present.get(), s);
                    continue;
                }
                if (retiredCodes.existsById(s.code())) {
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
                addSampleFigures(school, s);
                repository.save(school);
                created++;
            } catch (Exception e) {
                log.error("Could not seed school {}: {}", s.code(), e.getMessage());
            }
        }
        log.info("School seeding done: {} new school(s), {} already present or removed by an admin",
                created, SchoolSeedData.ALL.size() - created);
    }

    /**
     * Fills the sample 2023 score, floor score, quota and tuition. Like the other seed
     * figures they are illustrative, not official. A row is only filled while it has none
     * of them and its 2025 score is still the sample one, so figures an admin has corrected
     * are never mixed with invented ones.
     */
    private static void addSampleFigures(School school, SchoolSeedData.SeedSchool seed) {
        boolean untouched = false;
        int i = 0;
        for (SchoolSeedData.SeedMajor m : seed.majors()) {
            i++;
            for (SchoolMajor row : school.getMajors()) {
                if (!row.getCode().equals(m.code()) || !row.getMethod().equals(m.method())
                        || row.getScore2025() == null || m.s2025() == null
                        || row.getScore2025().compareTo(BigDecimal.valueOf(m.s2025())) != 0) {
                    continue;
                }
                untouched = true;
                if (row.getScore2023() != null || row.getFloorScore() != null || row.getQuota() != null) {
                    continue;
                }
                boolean thpt = "THPT".equals(m.method());
                BigDecimal before = row.getScore2024() == null ? row.getScore2025() : row.getScore2024();
                row.setScore2023(before.subtract(BigDecimal.valueOf(thpt ? 0.25 + 0.1 * (i % 3) : 1.5)));
                row.setFloorScore(BigDecimal.valueOf(thpt ? Math.floor(m.s2025()) - 6 : 50));
                row.setQuota(120 + 40 * ((i * 7) % 8));
            }
        }
        if (untouched && school.getTuition() == null) {
            school.setTuition("Công lập".equals(school.getType()) ? "24 - 30 triệu/năm" : "40 - 60 triệu/năm");
        }
    }
}
