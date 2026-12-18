package com.smartconstruction.project.contact;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProjectContactRepository extends JpaRepository<ProjectContact, Long> {

    List<ProjectContact> findByProjectIdOrderByPrimaryContactDescNameAsc(Long projectId);

    Optional<ProjectContact> findByIdAndProjectId(Long id, Long projectId);

    Optional<ProjectContact> findFirstByProjectIdOrderByCreatedAtAsc(Long projectId);

    Optional<ProjectContact> findFirstByProjectIdAndIdNotOrderByCreatedAtAsc(Long projectId, Long id);

    boolean existsByProjectId(Long projectId);

    boolean existsByProjectIdAndEmailIgnoreCase(Long projectId, String email);

    boolean existsByProjectIdAndEmailIgnoreCaseAndIdNot(Long projectId, String email, Long id);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update ProjectContact c set c.primaryContact = false where c.projectId = :projectId")
    void clearPrimary(@Param("projectId") Long projectId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update ProjectContact c set c.primaryContact = false "
            + "where c.projectId = :projectId and c.id <> :contactId")
    void clearPrimaryExcept(@Param("projectId") Long projectId, @Param("contactId") Long contactId);
}
