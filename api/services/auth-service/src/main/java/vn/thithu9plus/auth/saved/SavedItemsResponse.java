package vn.thithu9plus.auth.saved;

import java.util.List;

/** Newest first. */
public record SavedItemsResponse(List<Long> documents, List<String> schools) {
}
