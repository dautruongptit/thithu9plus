package vn.thithu9plus.document.web;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import vn.thithu9plus.document.auth.AuthSupport;
import vn.thithu9plus.document.domain.Document;
import vn.thithu9plus.document.repository.DeletedSeedRepository;
import vn.thithu9plus.document.repository.DocumentRepository;
import vn.thithu9plus.document.service.DocumentService;
import vn.thithu9plus.document.storage.PdfStorage;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class DocumentControllerTest {

    @TempDir
    Path dir;

    private final DocumentRepository repository = mock(DocumentRepository.class);
    private final Document doc = new Document();
    private MockMvc mvc;

    @BeforeEach
    void setUp() throws Exception {
        Files.writeString(dir.resolve("a.pdf"), "%PDF-test");
        doc.setId(5L);
        doc.setTitle("Bài tập Toán (có đáp án)");
        doc.setFilePath("a.pdf");
        when(repository.findById(5L)).thenReturn(Optional.of(doc));
        DocumentService service = new DocumentService(repository, mock(DeletedSeedRepository.class), new PdfStorage(dir.toString()));
        mvc = MockMvcBuilders.standaloneSetup(new DocumentController(service, mock(AuthSupport.class))).build();
    }

    @Test
    void download_isAttachment_andCounts() throws Exception {
        mvc.perform(get("/api/documents/5/download"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=\"Bai-tap-Toan-co-dap-an-5.pdf\""));
        verify(repository).incrementDownloads(5L);
    }

    @Test
    void inline_opensInBrowser_andDoesNotCount() throws Exception {
        mvc.perform(get("/api/documents/5/download?inline=1"))
                .andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(content().string("%PDF-test"))
                .andExpect(header().string("Content-Disposition", "inline; filename=\"Bai-tap-Toan-co-dap-an-5.pdf\""));
        verify(repository, never()).incrementDownloads(anyLong());
    }

    @Test
    void inline_neverRendersAMislabelledUploadAsHtml() throws Exception {
        doc.setContentType("text/html");
        mvc.perform(get("/api/documents/5/download?inline=1"))
                .andExpect(content().contentType("application/pdf"));
    }
}
