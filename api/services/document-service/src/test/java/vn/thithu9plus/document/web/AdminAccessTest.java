package vn.thithu9plus.document.web;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.util.unit.DataSize;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import vn.thithu9plus.common.security.JwtUtil;
import vn.thithu9plus.common.web.GlobalExceptionHandler;
import vn.thithu9plus.document.auth.AuthSupport;
import vn.thithu9plus.document.domain.Document;
import vn.thithu9plus.document.repository.DeletedSeedRepository;
import vn.thithu9plus.document.repository.DocumentRepository;
import vn.thithu9plus.document.service.DocumentService;
import vn.thithu9plus.document.storage.PdfStorage;

import java.nio.file.Path;
import java.util.Map;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Who may upload and delete, and what a refused upload looks like to the client. */
class AdminAccessTest {

    private final JwtUtil jwt = new JwtUtil("unit-test-secret-unit-test-secret-1234");

    @TempDir
    Path dir;

    private final DocumentRepository repository = mock(DocumentRepository.class);
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        when(repository.saveAndFlush(any(Document.class))).thenAnswer(i -> i.getArgument(0));
        DocumentService service = new DocumentService(repository, mock(DeletedSeedRepository.class), new PdfStorage(dir.toString()));
        mvc = MockMvcBuilders.standaloneSetup(new DocumentController(service, new AuthSupport(jwt)))
                .setControllerAdvice(new UploadErrorHandler(DataSize.ofMegabytes(25)), new GlobalExceptionHandler())
                .build();
    }

    private Cookie as(String role, long ttlMillis) {
        return new Cookie("auth_token", jwt.issue(Map.of("id", 1, "role", role), ttlMillis));
    }

    private static MockMultipartHttpServletRequestBuilder upload(String content) {
        MockMultipartHttpServletRequestBuilder request = multipart("/api/documents");
        request.file(new MockMultipartFile("file", "a.pdf", "application/pdf", content.getBytes()));
        request.param("title", "Đề cương").param("subject", "Toán");
        return request;
    }

    @Test
    void anonymousOrExpired_gets401() throws Exception {
        mvc.perform(upload("%PDF-1"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        mvc.perform(delete("/api/documents/1")).andExpect(status().isUnauthorized());
        mvc.perform(upload("%PDF-1").cookie(as("ADMIN", -1000)))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("INVALID_TOKEN"));
    }

    @Test
    void ordinaryUser_gets403_andNothingChanges() throws Exception {
        mvc.perform(upload("%PDF-1").cookie(as("USER", 60_000))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/documents/1").cookie(as("USER", 60_000))).andExpect(status().isForbidden());
        verify(repository, never()).saveAndFlush(any());
        verify(repository, never()).delete(any());
    }

    @Test
    void admin_canUploadAndDelete() throws Exception {
        mvc.perform(upload("%PDF-1").cookie(as("ADMIN", 60_000))).andExpect(status().isCreated());
        Document d = new Document();
        d.setFilePath("x.pdf");
        when(repository.findById(1L)).thenReturn(Optional.of(d));
        mvc.perform(delete("/api/documents/1").cookie(as("ADMIN", 60_000))).andExpect(status().isNoContent());
    }

    @Test
    void refusedUploads_haveShortErrors() throws Exception {
        mvc.perform(upload("MZ not a pdf").cookie(as("ADMIN", 60_000)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("NOT_PDF"));
        mvc.perform(multipart("/api/documents").param("title", "A").param("subject", "Toán").cookie(as("ADMIN", 60_000)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("EMPTY_FILE"));

        when(repository.saveAndFlush(any())).thenThrow(new MaxUploadSizeExceededException(1));
        mvc.perform(upload("%PDF-1").cookie(as("ADMIN", 60_000)))
                .andExpect(status().is(413)).andExpect(jsonPath("$.message").value("Tệp quá lớn, tối đa 25 MB"));
    }
}
