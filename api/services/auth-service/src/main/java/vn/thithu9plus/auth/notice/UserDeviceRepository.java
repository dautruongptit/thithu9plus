package vn.thithu9plus.auth.notice;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UserDeviceRepository extends JpaRepository<UserDevice, UserDevice.Key> {

    boolean existsByUserId(Long userId);
}
