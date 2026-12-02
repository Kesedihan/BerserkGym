package com.berserkgym.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import com.berserkgym.auth.DefaultMessageSender;
import com.berserkgym.exercise.ExerciseCatalogBootstrap;
import com.berserkgym.exercise.ExerciseRepository;
import com.berserkgym.gamification.StrengthStandards;
import com.berserkgym.social.StoryMediaStorage;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.AutoConfigurations;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.json.JsonMapper;

class JacksonAutoConfigurationTest {

    @Test
    void providesJackson3MapperToComponents() {
        new ApplicationContextRunner()
                .withConfiguration(AutoConfigurations.of(JacksonAutoConfiguration.class))
                .withUserConfiguration(ConsumersConfiguration.class)
                .run(context -> {
                    assertThat(context).hasSingleBean(JsonMapper.class);
                    assertThat(context).hasSingleBean(ExerciseCatalogBootstrap.class);
                    assertThat(context).hasSingleBean(StrengthStandards.class);
                    assertThat(context).hasSingleBean(StoryMediaStorage.class);
                    assertThat(context).hasSingleBean(DefaultMessageSender.class);
                });
    }

    @Configuration(proxyBeanMethods = false)
    @Import({ExerciseCatalogBootstrap.class, StrengthStandards.class, StoryMediaStorage.class,
            DefaultMessageSender.class})
    static class ConsumersConfiguration {

        @Bean
        ExerciseRepository exerciseRepository() {
            return mock(ExerciseRepository.class);
        }

        @Bean
        JdbcTemplate jdbcTemplate() {
            return mock(JdbcTemplate.class);
        }
    }
}
