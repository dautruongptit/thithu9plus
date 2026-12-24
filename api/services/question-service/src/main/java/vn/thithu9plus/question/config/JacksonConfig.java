package vn.thithu9plus.question.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Spring Boot 4's modular autoconfig does not expose a standalone ObjectMapper
 * bean from the web starter, so provide one for injection (used by DataSeeder).
 */
@Configuration
public class JacksonConfig {

    @Bean
    public ObjectMapper objectMapper() {
        return new ObjectMapper();
    }
}
