package vn.thithu9plus.auth.notice;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

import java.io.Serializable;

@Entity
@Table(name = "user_devices")
@IdClass(UserDevice.Key.class)
public class UserDevice {

    public record Key(Long userId, String device) implements Serializable {
    }

    @Id
    @Column(name = "user_id")
    private Long userId;
    @Id
    private String device;

    protected UserDevice() {
    }

    public UserDevice(Long userId, String device) {
        this.userId = userId;
        this.device = device;
    }
}
