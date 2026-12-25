package vn.thithu9plus.document.seed;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import vn.thithu9plus.document.domain.Document;
import vn.thithu9plus.document.repository.DeletedSeedRepository;
import vn.thithu9plus.document.repository.DocumentRepository;
import vn.thithu9plus.document.storage.PdfStorage;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class DocumentSeederTest {

    private static final int COUNT = DocumentSeedData.ALL.size();
    private static final DocumentSeedData.SeedDocument FIRST = DocumentSeedData.ALL.get(0);

    @TempDir
    Path tmp;

    private Path dir;
    private final DocumentRepository repository = mock(DocumentRepository.class);
    private final DeletedSeedRepository deletedSeeds = mock(DeletedSeedRepository.class);
    /** Records by file path, in insertion order: a tiny stand-in for the table. */
    private final Map<String, Document> table = new LinkedHashMap<>();

    @BeforeEach
    void backRepositoryWithMap() {
        dir = tmp.resolve("documents");
        when(repository.findFirstByFilePath(anyString()))
                .thenAnswer(i -> Optional.ofNullable(table.get(i.<String>getArgument(0))));
        when(repository.save(any(Document.class))).thenAnswer(i -> {
            Document d = i.getArgument(0);
            d.setId(table.size() + 1L);
            table.put(d.getFilePath(), d);
            return d;
        });
    }

    private void seed() {
        new DocumentSeeder(repository, deletedSeeds, new PdfStorage(dir.toString()), true).run();
    }

    @Test
    void disabled_doesNothing() {
        new DocumentSeeder(repository, deletedSeeds, new PdfStorage(dir.toString()), false).run();
        verifyNoInteractions(repository);
        assertTrue(Files.notExists(dir));
    }

    @Test
    void firstRun_writesFilesAndRecords_firstEntryNewest() throws Exception {
        seed();

        assertEquals(COUNT, table.size());
        for (Document d : table.values()) {
            Path file = dir.resolve(d.getFilePath());
            assertEquals(Files.size(file), d.getFileSize());
            assertEquals("application/pdf", d.getContentType());
        }
        assertEquals((long) COUNT, table.get(FIRST.storedName()).getId());
        try (var files = Files.list(dir)) {
            assertEquals(COUNT, files.count(), "no temporary file may be left behind");
        }
    }

    @Test
    void secondRun_changesNothing() throws Exception {
        seed();
        var before = Files.getLastModifiedTime(dir.resolve(FIRST.storedName()));
        seed();

        assertEquals(COUNT, table.size());
        verify(repository, times(COUNT)).save(any());
        verify(repository, never()).updateFileSize(anyLong(), anyLong());
        assertEquals(before, Files.getLastModifiedTime(dir.resolve(FIRST.storedName())));
    }

    @Test
    void missingOrDamagedFile_isRestored_withoutNewRecord() throws Exception {
        seed();
        Path gone = dir.resolve(FIRST.storedName());
        Path damaged = dir.resolve(DocumentSeedData.ALL.get(1).storedName());
        byte[] original = Files.readAllBytes(damaged);
        Files.delete(gone);
        Files.writeString(damaged, "broken");

        seed();

        assertTrue(Files.size(gone) > 0);
        assertArrayEquals(original, Files.readAllBytes(damaged));
        assertEquals(COUNT, table.size());
    }

    @Test
    void newBundledVersion_updatesOnlyTheSize() {
        seed();
        Document doc = table.get(FIRST.storedName());
        doc.setFileSize(1);
        doc.setDownloads(7);

        seed();

        verify(repository, times(1)).updateFileSize(anyLong(), anyLong());
        verify(repository, times(COUNT)).save(any());
        assertEquals(7, doc.getDownloads());
    }

    @Test
    void documentDeletedByAdmin_staysDeleted() {
        when(deletedSeeds.existsById(FIRST.storedName())).thenReturn(true);
        seed();
        assertEquals(COUNT - 1, table.size());
        assertTrue(Files.notExists(dir.resolve(FIRST.storedName())));
    }

    @Test
    void adminUpload_isNeverTouched() throws Exception {
        Files.createDirectories(dir);
        String name = "0123456789abcdef0123456789abcdef.pdf";
        Files.writeString(dir.resolve(name), "admin file");
        Document upload = new Document();
        upload.setFilePath(name);
        upload.setTitle(FIRST.title());
        table.put(name, upload);

        seed();

        assertEquals("admin file", Files.readString(dir.resolve(name)));
        assertEquals(COUNT + 1, table.size());
        assertEquals(0, upload.getFileSize());
    }

    @Test
    void unwritableStorage_isLogged_andCreatesNoRecord() throws Exception {
        Files.writeString(dir, "a file where the directory should be");
        assertDoesNotThrow(this::seed);
        assertTrue(table.isEmpty());
    }

    @Test
    void bundledPdfs_areIntactAfterTheBuild_andMatchTheManifest() throws Exception {
        Path source = Path.of("src/main/resources", DocumentSeedData.RESOURCE_DIR);
        for (var seed : DocumentSeedData.ALL) {
            byte[] built;
            try (var in = getClass().getClassLoader()
                    .getResourceAsStream(DocumentSeedData.RESOURCE_DIR + seed.file())) {
                built = in.readAllBytes();
            }
            // Maven resource filtering would corrupt a binary file; source and target must be identical.
            assertArrayEquals(Files.readAllBytes(source.resolve(seed.file())), built, seed.file());
            assertTrue(new String(built, 0, 5, StandardCharsets.US_ASCII).startsWith("%PDF-"), seed.file());
            assertTrue(new String(built, built.length - 16, 16, StandardCharsets.ISO_8859_1).contains("%%EOF"), seed.file());
            assertTrue(built.length < 300 * 1024, seed.file() + " is too large");
        }
        try (var files = Files.list(source)) {
            assertEquals(DocumentSeedData.ALL.stream().map(DocumentSeedData.SeedDocument::file).collect(Collectors.toSet()),
                    files.map(p -> p.getFileName().toString()).collect(Collectors.toSet()));
        }
        assertEquals(Set.of("Toán", "Vật lí", "Hóa học", "Sinh học", "Tiếng Anh"),
                DocumentSeedData.ALL.stream().map(DocumentSeedData.SeedDocument::subject).collect(Collectors.toSet()));
    }
}
