package vn.thithu9plus.auth.profile;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "user_avatars")
public class UserAvatar {

    @Id
    @Column(name = "user_id")
    private Long userId;
    @Column(nullable = false)
    private String image;

    protected UserAvatar() {
    }

    public UserAvatar(Long userId, String image) {
        this.userId = userId;
        this.image = image;
    }

    public String getImage() { return image; }
}
