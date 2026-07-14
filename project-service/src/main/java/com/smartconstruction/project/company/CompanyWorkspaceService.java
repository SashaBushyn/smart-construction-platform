package com.smartconstruction.project.company;

import com.smartconstruction.security.AuthenticatedUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CompanyWorkspaceService {

    private final CompanyRepository companyRepository;
    private final CompanyMemberRepository memberRepository;

    public CompanyWorkspaceService(CompanyRepository companyRepository,
                                   CompanyMemberRepository memberRepository) {
        this.companyRepository = companyRepository;
        this.memberRepository = memberRepository;
    }

    @Transactional
    public Long resolveCompanyIdForProjectCreate(AuthenticatedUser currentUser) {
        return memberRepository
                .findFirstByUserIdAndStatusOrderByCreatedAtAsc(currentUser.userId(), CompanyMemberStatus.ACTIVE)
                .map(CompanyMember::getCompanyId)
                .orElseGet(() -> createPersonalWorkspace(currentUser));
    }

    @Transactional
    public void ensureMember(Long companyId, Long userId, CompanyRole role) {
        memberRepository.findByCompanyIdAndUserId(companyId, userId)
                .ifPresentOrElse(
                        member -> {
                            member.setStatus(CompanyMemberStatus.ACTIVE);
                            if (roleRank(role) > roleRank(member.getRole())) {
                                member.setRole(role);
                            }
                        },
                        () -> memberRepository.save(new CompanyMember(companyId, userId, role))
                );
    }

    @Transactional(readOnly = true)
    public boolean isActiveMember(Long companyId, Long userId) {
        return memberRepository.existsByCompanyIdAndUserIdAndStatus(
                companyId,
                userId,
                CompanyMemberStatus.ACTIVE
        );
    }

    private Long createPersonalWorkspace(AuthenticatedUser currentUser) {
        String ownerName = currentUser.fullName() == null || currentUser.fullName().isBlank()
                ? "Personal"
                : currentUser.fullName().trim();
        Company company = companyRepository.save(
                new Company(ownerName + " Workspace", CompanyType.SELF_EMPLOYED, currentUser.userId())
        );
        memberRepository.save(new CompanyMember(company.getId(), currentUser.userId(), CompanyRole.OWNER));
        return company.getId();
    }

    private int roleRank(CompanyRole role) {
        return switch (role) {
            case OWNER -> 4;
            case ADMIN -> 3;
            case MANAGER -> 2;
            case WORKER -> 1;
        };
    }
}
