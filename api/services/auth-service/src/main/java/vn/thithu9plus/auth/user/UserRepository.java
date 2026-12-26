package vn.thithu9plus.auth.user;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    Optional<User> findByUsername(String username);

    /** Of these users, the ones who have a picture; without loading the pictures. */
    @Query("select a.userId from UserAvatar a where a.userId in :ids")
    List<Long> idsWithAvatar(@Param("ids") Collection<Long> ids);

    /** Case and, on MySQL, accents do not matter. {@code locate} takes the words literally. */
    @Query("select u from User u where locate(lower(:words), lower(u.name)) > 0 and locate('@', u.name) = 0 order by u.name, u.id")
    List<User> searchByName(@Param("words") String words, Pageable page);
}
