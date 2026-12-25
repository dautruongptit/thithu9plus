package vn.thithu9plus.auth.admin;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.ApplicationContext;
import org.springframework.stereotype.Component;
import vn.thithu9plus.auth.reset.PasswordResetService;
import vn.thithu9plus.auth.user.PasswordRules;

/**
 * One-off command run by {@code infrastructure/scripts/create-admin.sh} on the server.
 * It is the only way to become an administrator; no web endpoint grants the role.
 */
@Component
@ConditionalOnProperty(name = "app.create-admin", havingValue = "true")
public class CreateAdminCommand implements ApplicationRunner {

    static final int MIN_PASSWORD = 10;

    private final PasswordResetService service;
    private final ApplicationContext context;
    private final String email;
    private final String name;
    private final String password;

    public CreateAdminCommand(PasswordResetService service, ApplicationContext context,
                              @Value("${ADMIN_EMAIL:}") String email,
                              @Value("${ADMIN_NAME:Quản trị viên}") String name,
                              @Value("${ADMIN_PASSWORD:}") String password) {
        this.service = service;
        this.context = context;
        this.email = email.trim();
        this.name = name.isBlank() ? "Quản trị viên" : name.trim();
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        int code = 1;
        try {
            String problem = problem(email, password);
            if (problem != null) {
                System.out.println("LOI: " + problem);
            } else {
                boolean created = service.createOrResetAdmin(email, name, password);
                System.out.println(created
                        ? "OK: đã tạo tài khoản quản trị " + email
                        : "OK: tài khoản " + email + " đã là quản trị và dùng mật khẩu mới");
                code = 0;
            }
        } catch (Exception e) {
            System.out.println("LOI: " + e.getMessage());
        }
        int exit = code;
        System.exit(SpringApplication.exit(context, () -> exit));
    }

    static String problem(String email, String password) {
        if (!email.matches("\\S+@\\S+\\.\\S+")) {
            return "email không hợp lệ";
        }
        if (password.length() < MIN_PASSWORD) {
            return "mật khẩu cần ít nhất " + MIN_PASSWORD + " ký tự";
        }
        if (PasswordRules.tooLong(password)) {
            return "mật khẩu quá dài";
        }
        return null;
    }
}
