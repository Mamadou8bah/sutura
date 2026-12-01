package com.mamadou.sutura.common.config;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Stream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class CorsConfig {
  @Bean
  public CorsConfigurationSource corsConfigurationSource(
      @Value("${sutura.cors.allowed-origins:}") String origins,
      @Value("${sutura.cors.web-origin:}") String webOrigin,
      @Value("${sutura.cors.pwa-origins:}") String pwaOrigins) {
    CorsConfiguration config = new CorsConfiguration();
    config.setAllowedOrigins(
        Stream.of(webOrigin, origins, pwaOrigins).flatMap(value -> Arrays.stream(value.split(",")))
            .map(String::trim).filter(s -> !s.isEmpty()).distinct().toList());
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
    config.setAllowedHeaders(
        List.of(
            "Authorization", "Content-Type", "X-Api-Key", "Idempotency-Key", "X-Correlation-ID"));
    config.setExposedHeaders(List.of("X-Correlation-ID", "Retry-After"));
    config.setAllowCredentials(false);
    config.setMaxAge(3600L);
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", config);
    return source;
  }
}
