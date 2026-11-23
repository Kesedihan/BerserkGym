package com.berserkgym.admin;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MotivationalMessageRepository extends JpaRepository<MotivationalMessage, Long> {
    List<MotivationalMessage> findAllByActiveTrueOrderById();

    Page<MotivationalMessage> findAllByActive(Boolean active, Pageable pageable);

    Page<MotivationalMessage> findAllByTextContainingIgnoreCase(String text, Pageable pageable);

    Page<MotivationalMessage> findAllByActiveAndTextContainingIgnoreCase(Boolean active, String text, Pageable pageable);

    default Page<MotivationalMessage> findFiltered(Boolean active, String query, Pageable pageable) {
        if (query == null) {
            return active == null ? findAll(pageable) : findAllByActive(active, pageable);
        }
        return active == null
                ? findAllByTextContainingIgnoreCase(query, pageable)
                : findAllByActiveAndTextContainingIgnoreCase(active, query, pageable);
    }

    long countByActiveTrue();
}
