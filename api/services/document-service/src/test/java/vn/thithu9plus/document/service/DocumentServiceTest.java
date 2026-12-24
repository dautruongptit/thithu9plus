package vn.thithu9plus.document.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.document.dto.DocumentResponse;
import vn.thithu9plus.document.repository.DocumentRepository;
import vn.thithu9plus.document.repository.DocumentRepository.DocRow;
import vn.thithu9plus.document.storage.PdfStorage;

import java.time.Instant;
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

    @Test
    void get_notFound_throws404() {
        when(repository.findRowById(7L)).thenReturn(Optional.empty());
        BusinessException ex = assertThrows(BusinessException.class, () -> service.get(7L));
        assertEquals(404, ex.getStatus());
    }

    @Test
    void download_incrementsCounterAndResolvesPath() {
        DocRow row = new DocRow(3L, "Tổng ôn Toán 12", "Toán", "Hàm số", null,
                "abc.pdf", 1000L, "application/pdf", 0L, Instant.now());
        when(repository.findRowById(3L)).thenReturn(Optional.of(row));
        when(storage.resolve("abc.pdf")).thenReturn(java.nio.file.Path.of("abc.pdf"));

        DownloadFile f = service.download(3L);

        verify(repository).incrementDownloads(3L);
        assertEquals("application/pdf", f.contentType());
    }

    @Test
    void list_delegatesToRepository() {
        when(repository.list("Toán", null)).thenReturn(List.of(
                new DocumentResponse(1L, "A", "Toán", null, null, 10, "application/pdf", 0, Instant.now())));
        assertEquals(1, service.list("Toán", null).size());
    }
}
