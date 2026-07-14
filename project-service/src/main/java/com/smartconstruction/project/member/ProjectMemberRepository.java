package com.smartconstruction.project.member;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProjectMemberRepository extends JpaRepository<ProjectMember, Long> {

    List<ProjectMember> findByProjectIdOrderByCreatedAtAsc(Long projectId);

    Optional<ProjectMember> findByProjectIdAndUserId(Long projectId, Long userId);

    boolean existsByProjectIdAndUserId(Long projectId, Long userId);

    void deleteByProjectIdAndUserId(Long projectId, Long userId);

    @Modifying
    @Query("delete from ProjectMember pm where pm.userId = :userId and pm.projectId in "
            + "(select p.id from Project p where p.companyId = :companyId)")
    void deleteByCompanyIdAndUserId(@Param("companyId") Long companyId, @Param("userId") Long userId);
}
