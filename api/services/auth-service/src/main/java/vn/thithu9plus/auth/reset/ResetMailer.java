package vn.thithu9plus.auth.reset;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

import java.util.concurrent.CompletableFuture;

/** Sends the reset link. Works only when MAIL_HOST, MAIL_FROM and APP_PUBLIC_URL are set. */
@Component
public class ResetMailer {

    private static final Logger log = LoggerFactory.getLogger(ResetMailer.class);

    private final ObjectProvider<JavaMailSender> sender;
    private final String host;
    private final String from;
    private final String publicUrl;

    public ResetMailer(ObjectProvider<JavaMailSender> sender,
                       @Value("${spring.mail.host:}") String host,
                       @Value("${app.mail.from:}") String from,
                       @Value("${app.public-url:}") String publicUrl) {
        this.sender = sender;
        this.host = host;
        this.from = from;
        this.publicUrl = publicUrl.replaceAll("/+$", "");
    }

    public boolean isConfigured() {
        return !host.isBlank() && !from.isBlank() && !publicUrl.isBlank();
    }

    /**
     * Sent in the background: a slow mail server must not hold the request, and the
     * response time must not reveal whether the address has an account.
     */
    public void send(String to, String name, String linkPath, long minutes) {
        SimpleMailMessage mail = new SimpleMailMessage();
        mail.setFrom(from);
        mail.setTo(to);
        mail.setSubject("Đặt lại mật khẩu Sĩ Tử 9+");
        mail.setText("""
                Chào %s,

                Bạn vừa yêu cầu đặt lại mật khẩu Sĩ Tử 9+. Mở liên kết sau để chọn mật khẩu mới (dùng được một lần, trong %d phút):

                %s

                Nếu bạn không yêu cầu, hãy bỏ qua email này. Mật khẩu của bạn không thay đổi.
                """.formatted(name, minutes, publicUrl + linkPath));
        CompletableFuture.runAsync(() -> {
            try {
                sender.getObject().send(mail);
            } catch (Exception e) {
                log.error("Could not send password reset email: {}", e.toString());
            }
        });
    }
}
