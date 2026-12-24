package vn.thithu9plus.document.service;

import java.nio.file.Path;

public record DownloadFile(Path path, String downloadName, String contentType) {
}
