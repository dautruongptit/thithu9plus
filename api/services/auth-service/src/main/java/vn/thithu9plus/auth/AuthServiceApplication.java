package vn.thithu9plus.auth;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.ComponentScan;

/**
 * Auth service entry point.
 * Scans its own package plus {@code vn.thithu9plus.common} so the shared
 * exception handler and utilities are picked up.
 */
@SpringBootApplication
@ComponentScan(basePackages = {"vn.thithu9plus.auth", "vn.thithu9plus.common"})
public class AuthServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(AuthServiceApplication.class, args);
    }
}
