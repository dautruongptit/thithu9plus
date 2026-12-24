package vn.thithu9plus.document.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.document.domain.Document;
import vn.thithu9plus.document.repository.DocumentRepository;
import vn.thithu9plus.document.storage.PdfStorage;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class DocumentServiceTest {

    private final DocumentRepository repository = mock(DocumentRepository.class);
    private final PdfStorage storage = mock(PdfStorage.class);
    private final DocumentService service = new DocumentService(repository, storage);

    private Document doc(long id, String filePath) {
        Document d = new Document();
        d.setId(id);
        d.setTitle("Tổng ôn Toán 12");
        d.setSubject("Toán");
        d.setTopic("Hàm số");
        d.setFilePath(filePath);
        d.setFileSize(1000L);
        d.setContentType("application/pdf");
        d.setDownloads(0L);
        return d;
    }

    @Test
    void get_notFound_throws404() {
        when(repository.findById(7L)).thenReturn(Optional.empty());
        BusinessException ex = assertThrows(BusinessException.class, () -> service.get(7L));
        assertEquals(404, ex.getStatus());
    }

    @Test
    void download_incrementsCounterAndResolvesPath() {
        when(repository.findById(3L)).thenReturn(Optional.of(doc(3L, "abc.pdf")));
        when(storage.resolve("abc.pdf")).thenReturn(java.nio.file.Path.of("abc.pdf"));

        DownloadFile f = service.download(3L);

        verify(repository).incrementDownloads(3L);
        assertEquals("application/pdf", f.contentType());
    }

    @Test
    void list_delegatesToRepository() {
        when(repository.search("Toán", null)).thenReturn(List.of(doc(1L, "a.pdf")));
        assertEquals(1, service.list("Toán", null).size());
    }
}
