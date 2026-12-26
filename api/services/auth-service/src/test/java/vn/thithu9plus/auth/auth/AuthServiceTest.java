package vn.thithu9plus.auth.auth;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import vn.thithu9plus.auth.auth.dto.LoginRequest;
import vn.thithu9plus.auth.auth.dto.RegisterRequest;
import vn.thithu9plus.auth.auth.dto.UserResponse;
import vn.thithu9plus.auth.token.RefreshToken;
import vn.thithu9plus.auth.token.RefreshTokenRepository;
import vn.thithu9plus.auth.user.Role;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.security.JwtUtil;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Pure unit tests for {@link AuthService} (mocked repositories, no DB).
 */
class AuthServiceTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final RefreshTokenRepository refreshTokenRepository = mock(RefreshTokenRepository.class);
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final JwtUtil jwtUtil = new JwtUtil("test-secret-test-secret-test-secret-123");

    private final AuthService service = new AuthService(
            userRepository, refreshTokenRepository, passwordEncoder, jwtUtil,
            900_000L, 1_209_600_000L);

    @Test
    void register_createsUser() {
        when(userRepository.existsByEmail("a@b.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });

        UserResponse res = service.register(new RegisterRequest("a@b.com", "Secret-123", "An", true));

        assertEquals(1L, res.id());
        assertEquals("a@b.com", res.email());
        assertEquals("USER", res.role());
        assertTrue(res.username().matches("user\\d{8}"));
    }

    @Test
    void register_duplicateEmail_throws() {
        when(userRepository.existsByEmail("a@b.com")).thenReturn(true);

        BusinessException ex = assertThrows(BusinessException.class,
                () -> service.register(new RegisterRequest("a@b.com", "Secret-123", "An", true)));
        assertEquals(409, ex.getStatus());
    }

    @Test
    void login_wrongPassword_throws() {
        User u = new User();
        u.setId(1L);
        u.setEmail("a@b.com");
        u.setName("An");
        u.setRole(Role.USER);
        u.setPasswordHash(passwordEncoder.encode("correct-password"));
        when(userRepository.findByEmail("a@b.com")).thenReturn(Optional.of(u));

        BusinessException ex = assertThrows(BusinessException.class,
                () -> service.login(new LoginRequest("a@b.com", "wrong-password")));
        assertEquals(401, ex.getStatus());
    }

    @Test
    void login_valid_issuesTokens() {
        User u = new User();
        u.setId(7L);
        u.setEmail("a@b.com");
        u.setName("An");
        u.setRole(Role.USER);
        u.setPasswordHash(passwordEncoder.encode("correct-password"));
        when(userRepository.findByEmail("a@b.com")).thenReturn(Optional.of(u));
        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));

        AuthService.AuthTokens tokens = service.login(new LoginRequest("a@b.com", "correct-password"));

        assertNotNull(tokens.accessToken());
        assertNotNull(tokens.refreshToken());
        assertEquals(7L, tokens.user().id());
        // access token must carry the shared claim set
        assertEquals("a@b.com", jwtUtil.verify(tokens.accessToken()).get("email"));
    }
}
