package com.berserkgym.common;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Reloj de la aplicación en la zona horaria del gimnasio. Todos los servicios usan
 * {@code LocalDate.now(clock)} para que "hoy" signifique lo mismo en rachas, vencimientos y afluencia.
 */
@Configuration
public class TimeConfig {

    @Bean
    public Clock clock(AppProperties props) {
        return Clock.system(ZoneId.of(props.timezone()));
    }
}
