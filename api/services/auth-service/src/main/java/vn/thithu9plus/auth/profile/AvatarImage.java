package vn.thithu9plus.auth.profile;

import vn.thithu9plus.common.exception.BusinessException;

import java.util.Base64;

/** Accepts only a small JPEG or PNG whose bytes really are that kind of picture. */
final class AvatarImage {

    static final int MAX_BYTES = 150 * 1024;

    private AvatarImage() {
    }

    /** Returns the picture as a data address rebuilt from the checked bytes. */
    static String check(String address) {
        if (address != null && address.length() <= MAX_BYTES * 2) {
            for (String type : new String[] {"image/jpeg", "image/png"}) {
                String prefix = "data:" + type + ";base64,";
                if (address.startsWith(prefix)) {
                    byte[] bytes = decode(address.substring(prefix.length()));
                    if (bytes.length <= MAX_BYTES && starts(bytes, type.equals("image/png")
                            ? new int[] {0x89, 'P', 'N', 'G'} : new int[] {0xFF, 0xD8, 0xFF})) {
                        return prefix + Base64.getEncoder().encodeToString(bytes);
                    }
                }
            }
        }
        throw new BusinessException(400, "INVALID_IMAGE", "Ảnh không hợp lệ. Hãy chọn ảnh JPG hoặc PNG khác.");
    }

    private static byte[] decode(String base64) {
        try {
            return Base64.getDecoder().decode(base64);
        } catch (IllegalArgumentException e) {
            return new byte[0];
        }
    }

    private static boolean starts(byte[] bytes, int[] head) {
        if (bytes.length < head.length) {
            return false;
        }
        for (int i = 0; i < head.length; i++) {
            if ((bytes[i] & 0xFF) != head[i]) {
                return false;
            }
        }
        return true;
    }
}
