package com.smartconstruction.project.company;

import com.smartconstruction.project.member.ProjectMemberRepository;
import com.smartconstruction.security.AuthenticatedUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class CompanyTeamService {

    private final CompanyRepository companyRepository;
    private final CompanyMemberRepository memberRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final AuthUserClient authUserClient;

    public CompanyTeamService(CompanyRepository companyRepository,
                              CompanyMemberRepository memberRepository,
                              ProjectMemberRepository projectMemberRepository,
                              AuthUserClient authUserClient) {
        this.companyRepository = companyRepository;
        this.memberRepository = memberRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.authUserClient = authUserClient;
    }

    @Transactional(readOnly = true)
    public CompanyTeamResponse getCurrentTeam(AuthenticatedUser currentUser) {
        CompanyMember manager = requireManagerMembership(currentUser);
        Company company = companyRepository.findById(manager.getCompanyId())
                .orElseThrow(() -> new CompanyAccessException("Company was not found"));
        List<CompanyMember> members = memberRepository.findByCompanyIdOrderByCreatedAtAsc(company.getId());
        Map<Long, AuthUserProfile> users = authUserClient.list(
                        members.stream().map(CompanyMember::getUserId).toList()
                ).stream()
                .collect(Collectors.toMap(AuthUserProfile::id, Function.identity()));

        List<CompanyTeamMemberResponse> responses = members.stream()
                .map(member -> toResponse(member, users.get(member.getUserId())))
                .toList();
        long activeSeats = members.stream()
                .filter(member -> member.getStatus() == CompanyMemberStatus.ACTIVE)
                .count();
        return new CompanyTeamResponse(
                company.getId(),
                company.getName(),
                company.getType(),
                activeSeats,
                null,
                null,
                responses
        );
    }

    @Transactional
    public CompanyTeamMemberResponse updateProfile(Long userId,
                                                   UpdateCompanyMemberRequest request,
                                                   AuthenticatedUser currentUser) {
        CompanyMember manager = requireManagerMembership(currentUser);
        CompanyMember target = requireMember(manager.getCompanyId(), userId);
        AuthUserProfile user = authUserClient.update(userId, request);
        return toResponse(target, user);
    }

    @Transactional
    public CompanyTeamMemberResponse updateStatus(Long userId,
                                                  UpdateCompanyMemberStatusRequest request,
                                                  AuthenticatedUser currentUser) {
        CompanyMember manager = requireManagerMembership(currentUser);
        CompanyMember target = requireMember(manager.getCompanyId(), userId);
        if (target.getRole() == CompanyRole.OWNER) {
            throw new CompanyAccessException("The company owner cannot be blocked");
        }
        if (target.getUserId().equals(currentUser.userId())) {
            throw new CompanyAccessException("You cannot block your own company membership");
        }
        target.setStatus(request.status());
        if (request.status() == CompanyMemberStatus.DISABLED) {
            projectMemberRepository.deleteByCompanyIdAndUserId(manager.getCompanyId(), userId);
        }
        memberRepository.saveAndFlush(target);
        AuthUserProfile user = authUserClient.list(List.of(userId)).stream()
                .findFirst()
                .orElseThrow(() -> new CompanyMemberNotFoundException(userId));
        return toResponse(target, user);
    }

    public CompanyMember requireManagerMembership(AuthenticatedUser currentUser) {
        CompanyMember membership = memberRepository
                .findFirstByUserIdAndStatusOrderByCreatedAtAsc(
                        currentUser.userId(),
                        CompanyMemberStatus.ACTIVE
                )
                .orElseThrow(() -> new CompanyAccessException("You do not belong to an active company"));
        if (membership.getRole() == CompanyRole.WORKER) {
            throw new CompanyAccessException("You are not allowed to manage this team");
        }
        return membership;
    }

    private CompanyMember requireMember(Long companyId, Long userId) {
        return memberRepository.findByCompanyIdAndUserId(companyId, userId)
                .orElseThrow(() -> new CompanyMemberNotFoundException(userId));
    }

    private CompanyTeamMemberResponse toResponse(CompanyMember member, AuthUserProfile user) {
        if (user == null) {
            throw new CompanyMemberNotFoundException(member.getUserId());
        }
        return new CompanyTeamMemberResponse(
                member.getUserId(),
                user.fullName(),
                user.email(),
                user.role(),
                member.getRole(),
                member.getStatus(),
                member.getCreatedAt()
        );
    }
}
