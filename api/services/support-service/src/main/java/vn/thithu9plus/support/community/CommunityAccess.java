package vn.thithu9plus.support.community;

import org.springframework.stereotype.Component;
import vn.thithu9plus.common.exception.BusinessException;

/** Who may change things. Asked afresh, so a suspension counts at once. */
@Component
public class CommunityAccess {

    private final MemberDirectory directory;

    public CommunityAccess(MemberDirectory directory) {
        this.directory = directory;
    }

    public Member writer(long userId) {
        return directory.fresh(userId).filter(Member::active).orElseThrow(() -> new BusinessException(403, "ACCOUNT_BLOCKED",
                "Tài khoản đang bị tạm ngưng hoặc khóa nên không thực hiện được"));
    }

    public Member admin(long userId) {
        Member member = writer(userId);
        if (!member.admin()) {
            throw new BusinessException(403, "FORBIDDEN", "Chỉ quản trị viên");
        }
        return member;
    }
}
