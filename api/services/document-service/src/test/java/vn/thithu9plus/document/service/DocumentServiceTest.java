package vn.thithu9plus.document.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.mock.web.MockMultipartFile;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.document.domain.DeletedSeed;
import vn.thithu9plus.document.domain.Document;
import vn.thithu9plus.document.repository.DeletedSeedRepository;
import vn.thithu9plus.document.repository.DocumentRepository;
import vn.thithu9plus.document.storage.PdfStorage;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DocumentServiceTest {

    private static final String PDF = "%PDF-1.7 test";

    @TempDir
    Path dir;

    private final DocumentRepository repository = mock(DocumentRepository.class);
    private final DeletedSeedRepository deletedSeeds = mock(DeletedSeedRepository.class);
    private DocumentService service;

    @BeforeEach
    void setUp() {
        service = new DocumentService(repository, deletedSeeds, new PdfStorage(dir.toString()));
        when(repository.saveAndFlush(any(Document.class))).thenAnswer(i -> i.getArgument(0));
    }

    private Document stored(long id, String filePath) throws IOException {
        Files.writeString(dir.resolve(filePath), PDF);
        Document d = new Document();
        d.setId(id);
        d.setTitle("Tổng ôn Toán 12");
        d.setFilePath(filePath);
        when(repository.findById(id)).thenReturn(Optional.of(d));
        return d;
    }

    private static MockMultipartFile file(String name, String type, String content) {
        return new MockMultipartFile("file", name, type, content.getBytes(StandardCharsets.UTF_8));
    }

    private long filesOnDisk() throws IOException {
        try (var files = Files.list(dir)) {
            return files.count();
        }
    }

    private BusinessException uploadFails(String title, String subject, MockMultipartFile file) {
        return assertThrows(BusinessException.class, () -> service.upload(1L, title, subject, null, null, file));
    }

    @Test
    void get_notFound_throws404() {
        when(repository.findById(7L)).thenReturn(Optional.empty());
        assertEquals(404, assertThrows(BusinessException.class, () -> service.get(7L)).getStatus());
    }

    @Test
    void download_incrementsCounterAndResolvesPath() throws Exception {
        stored(3L, "abc.pdf");
        DownloadFile f = service.download(3L);
        verify(repository).incrementDownloads(3L);
        assertEquals("application/pdf", f.contentType());
        assertTrue(Files.exists(f.path()));
    }

    @Test
    void list_delegatesToRepository() {
        when(repository.search(eq("Toán"), isNull(), isNull(), isNull(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(new Document())));
        assertEquals(1, service.list("Toán", null, null, null, null, null, 6).getContent().size());
    }

    @Test
    void upload_trimsFields_storesFile_andIgnoresTheClaimedType() throws Exception {
        service.upload(9L, "  Đề cương  ", " Vật lí ", "  ", null, file("a.html", "text/html", PDF));

        ArgumentCaptor<Document> saved = ArgumentCaptor.forClass(Document.class);
        verify(repository).saveAndFlush(saved.capture());
        Document d = saved.getValue();
        assertEquals("Đề cương", d.getTitle());
        assertEquals("Vật lí", d.getSubject());
        assertNull(d.getTopic());
        assertEquals("application/pdf", d.getContentType());
        assertEquals(9L, d.getUploadedBy());
        assertEquals(PDF, Files.readString(dir.resolve(d.getFilePath())));
    }

    @Test
    void upload_rejectsAFileThatIsNotReallyAPdf() throws Exception {
        BusinessException ex = uploadFails("A", "Toán", file("fake.pdf", "application/pdf", "<html>not a pdf</html>"));
        assertEquals(400, ex.getStatus());
        assertEquals("NOT_PDF", ex.getCode());
        assertEquals(0, filesOnDisk());
    }

    @Test
    void upload_rejectsMissingOrEmptyFile() {
        assertEquals("EMPTY_FILE", uploadFails("A", "Toán", null).getCode());
        assertEquals("EMPTY_FILE", uploadFails("A", "Toán", file("a.pdf", "application/pdf", "")).getCode());
    }

    @Test
    void upload_rejectsBadFields_beforeWritingAnything() throws Exception {
        MockMultipartFile ok = file("a.pdf", "application/pdf", PDF);
        assertEquals("Tiêu đề không được để trống", uploadFails(" ", "Toán", ok).getMessage());
        assertEquals("Môn không được để trống", uploadFails("A", null, ok).getMessage());
        assertTrue(uploadFails("A", "Vật lý", ok).getMessage().contains("Vật lí"));
        assertEquals("Tiêu đề dài tối đa 255 ký tự", uploadFails("a".repeat(256), "Toán", ok).getMessage());
        assertEquals(0, filesOnDisk());
    }

    @Test
    void upload_removesTheFileWhenTheRecordCannotBeSaved() throws Exception {
        when(repository.saveAndFlush(any(Document.class))).thenThrow(new IllegalStateException("db down"));
        assertThrows(IllegalStateException.class,
                () -> service.upload(1L, "A", "Toán", null, null, file("a.pdf", "application/pdf", PDF)));
        assertEquals(0, filesOnDisk());
    }

    @Test
    void delete_bundledDocument_isRemembered() throws Exception {
        Document d = stored(4L, "seed-toan.pdf");
        service.delete(4L);

        ArgumentCaptor<DeletedSeed> remembered = ArgumentCaptor.forClass(DeletedSeed.class);
        verify(deletedSeeds).save(remembered.capture());
        assertEquals("seed-toan.pdf", remembered.getValue().getFilePath());
        verify(repository).delete(d);
        assertEquals(0, filesOnDisk());
    }

    @Test
    void delete_upload_isNotRemembered() throws Exception {
        stored(5L, "0123456789abcdef0123456789abcdef.pdf");
        service.delete(5L);
        verify(deletedSeeds, never()).save(any());
        assertEquals(0, filesOnDisk());
    }
}
