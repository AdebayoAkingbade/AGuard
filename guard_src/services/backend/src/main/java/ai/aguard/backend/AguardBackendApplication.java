package ai.aguard.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class AguardBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(AguardBackendApplication.class, args);
    }
}
