package com.berserkgym.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.CALLS_REAL_METHODS;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

class MotivationalMessageRepositoryTest {

    @Test
    void dispatchesOptionalFiltersWithoutBindingNullParameters() {
        MotivationalMessageRepository repository = mock(MotivationalMessageRepository.class, CALLS_REAL_METHODS);
        Pageable pageable = PageRequest.of(0, 10);
        Page<MotivationalMessage> result = new PageImpl<>(List.of());

        doReturn(result).when(repository).findAll(pageable);
        doReturn(result).when(repository).findAllByActive(false, pageable);
        doReturn(result).when(repository).findAllByTextContainingIgnoreCase("fuerza", pageable);
        doReturn(result).when(repository).findAllByActiveAndTextContainingIgnoreCase(false, "fuerza", pageable);

        assertThat(repository.findFiltered(null, null, pageable)).isSameAs(result);
        assertThat(repository.findFiltered(false, null, pageable)).isSameAs(result);
        assertThat(repository.findFiltered(null, "fuerza", pageable)).isSameAs(result);
        assertThat(repository.findFiltered(false, "fuerza", pageable)).isSameAs(result);

        verify(repository).findAll(pageable);
        verify(repository).findAllByActive(false, pageable);
        verify(repository).findAllByTextContainingIgnoreCase("fuerza", pageable);
        verify(repository).findAllByActiveAndTextContainingIgnoreCase(false, "fuerza", pageable);
    }
}
