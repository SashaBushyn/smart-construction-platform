package com.smartconstruction.project.company;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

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
}
