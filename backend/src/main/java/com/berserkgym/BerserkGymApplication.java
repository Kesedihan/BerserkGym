package com.berserkgym;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class BerserkGymApplication {

    public static void main(String[] args) {
        SpringApplication.run(BerserkGymApplication.class, args);
    }
}
