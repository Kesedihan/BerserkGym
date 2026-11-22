package com.berserkgym.admin;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface QuickNoteRepository extends JpaRepository<QuickNote, Long> {

    @Query("select n from QuickNote n join fetch n.author order by n.done asc, n.pinned desc, n.updatedAt desc")
    List<QuickNote> findAllOrdered();
}
