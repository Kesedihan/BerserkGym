package com.berserkgym.common;

import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

@Component("productionJwtSecretValidator")
public class ProductionJwtValidator {

    public ProductionJwtValidator(AppProperties properties, Environment environment) {
        if (java.util.Arrays.asList(environment.getActiveProfiles()).contains("prod")
                || java.util.Arrays.asList(environment.getDefaultProfiles()).contains("prod")) {
            properties.validateProductionJwtSecret();
        }
    }
}
