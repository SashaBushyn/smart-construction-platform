package com.smartconstruction.project.company;

import com.smartconstruction.security.AuthenticatedUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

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
    public CompanyResponse ensureCurrentWorkspace(CreateCompanyRequest request, AuthenticatedUser currentUser) {
        return memberRepository
                .findFirstByUserIdAndStatusOrderByCreatedAtAsc(currentUser.userId(), CompanyMemberStatus.ACTIVE)
                .map(CompanyMember::getCompanyId)
                .flatMap(companyRepository::findById)
                .map(CompanyResponse::from)
                .orElseGet(() -> createWorkspace(request, currentUser));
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

    @Transactional(readOnly = true)
    public boolean isActiveWorker(Long companyId, Long userId) {
        return memberRepository.existsByCompanyIdAndUserIdAndRoleAndStatus(
                companyId,
                userId,
                CompanyRole.WORKER,
                CompanyMemberStatus.ACTIVE
        );
    }

    @Transactional(readOnly = true)
    public List<Long> listActiveWorkerIds(Long companyId) {
        return memberRepository.findByCompanyIdAndRoleAndStatusOrderByCreatedAtAsc(
                        companyId,
                        CompanyRole.WORKER,
                        CompanyMemberStatus.ACTIVE
                ).stream()
                .map(CompanyMember::getUserId)
                .toList();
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

    private CompanyResponse createWorkspace(CreateCompanyRequest request, AuthenticatedUser currentUser) {
        Company company = companyRepository.save(
                new Company(request.name().trim(), request.type(), currentUser.userId())
        );
        memberRepository.save(new CompanyMember(company.getId(), currentUser.userId(), CompanyRole.OWNER));
        return CompanyResponse.from(company);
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
