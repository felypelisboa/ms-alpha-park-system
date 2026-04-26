package com.parkingsystem.api.health;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    @Value("${spring.application.name:parking-system-api}")
    private String serviceName;

    @Value("${info.app.version:0.0.1-SNAPSHOT}")
    private String version;

    @GetMapping
    public Map<String, Object> health() {
        return Map.of(
                "status", "UP",
                "service", serviceName,
                "version", version,
                "timestamp", Instant.now().toString()
        );
    }
}
