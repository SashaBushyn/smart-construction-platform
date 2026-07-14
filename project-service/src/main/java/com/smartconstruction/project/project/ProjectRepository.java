package com.smartconstruction.project.project;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ProjectRepository extends JpaRepository<Project, Long> {

    Page<Project> findByManagerUserId(Long managerUserId, Pageable pageable);

    // Проєкти, де користувач є учасником (для видимості WORKER).
    @Query("select p from Project p where p.id in "
            + "(select pm.projectId from ProjectMember pm where pm.userId = :userId) and p.companyId in "
            + "(select cm.companyId from CompanyMember cm where cm.userId = :userId "
            + "and cm.status = com.smartconstruction.project.company.CompanyMemberStatus.ACTIVE)")
    Page<Project> findByMemberUserId(@Param("userId") Long userId, Pageable pageable);

    @Query("select p.status as status, count(p) as count from Project p group by p.status")
    List<ProjectStatusCount> countGroupedByStatus();

    @Query("select p.status as status, count(p) as count from Project p "
            + "where p.managerUserId = :managerUserId group by p.status")
    List<ProjectStatusCount> countGroupedByStatusForManager(@Param("managerUserId") Long managerUserId);

    @Query("select p.status as status, count(p) as count from Project p where p.id in "
            + "(select pm.projectId from ProjectMember pm where pm.userId = :userId) and p.companyId in "
            + "(select cm.companyId from CompanyMember cm where cm.userId = :userId "
            + "and cm.status = com.smartconstruction.project.company.CompanyMemberStatus.ACTIVE) "
            + "group by p.status")
    List<ProjectStatusCount> countGroupedByStatusForMember(@Param("userId") Long userId);
}
