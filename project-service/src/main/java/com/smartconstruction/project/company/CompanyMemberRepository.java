package com.smartconstruction.project.company;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.List;

public interface CompanyMemberRepository extends JpaRepository<CompanyMember, Long> {

    Optional<CompanyMember> findFirstByUserIdAndStatusOrderByCreatedAtAsc(
            Long userId,
            CompanyMemberStatus status
    );

    Optional<CompanyMember> findByCompanyIdAndUserId(Long companyId, Long userId);

    boolean existsByCompanyIdAndUserIdAndStatus(
            Long companyId,
            Long userId,
            CompanyMemberStatus status
    );

    boolean existsByCompanyIdAndUserIdAndRoleAndStatus(
            Long companyId,
            Long userId,
            CompanyRole role,
            CompanyMemberStatus status
    );

    List<CompanyMember> findByCompanyIdAndRoleAndStatusOrderByCreatedAtAsc(
            Long companyId,
            CompanyRole role,
            CompanyMemberStatus status
    );

    List<CompanyMember> findByCompanyIdOrderByCreatedAtAsc(Long companyId);
}
