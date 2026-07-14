package com.smartconstruction.project.invitation;

import com.smartconstruction.project.company.Company;
import com.smartconstruction.project.company.CompanyRepository;
import com.smartconstruction.project.company.CompanyRole;
import com.smartconstruction.project.company.CompanyWorkspaceService;
import com.smartconstruction.project.company.CompanyMember;
import com.smartconstruction.project.company.CompanyTeamService;
import com.smartconstruction.project.member.ProjectMember;
import com.smartconstruction.project.member.ProjectMemberRepository;
import com.smartconstruction.project.project.Project;
import com.smartconstruction.project.project.ProjectNotFoundException;
import com.smartconstruction.project.project.ProjectRepository;
import com.smartconstruction.security.AuthenticatedUser;
import com.smartconstruction.security.Role;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

@Service
public class InvitationService {

    private static final int TOKEN_BYTES = 32;
    private static final long INVITATION_TTL_DAYS = 7;

    private final InvitationRepository invitationRepository;
    private final ProjectRepository projectRepository;
    private final CompanyRepository companyRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final CompanyWorkspaceService companyWorkspaceService;
    private final CompanyTeamService companyTeamService;
    private final SecureRandom secureRandom = new SecureRandom();

    public InvitationService(InvitationRepository invitationRepository,
                             ProjectRepository projectRepository,
                             CompanyRepository companyRepository,
                             ProjectMemberRepository projectMemberRepository,
                             CompanyWorkspaceService companyWorkspaceService,
                             CompanyTeamService companyTeamService) {
        this.invitationRepository = invitationRepository;
        this.projectRepository = projectRepository;
        this.companyRepository = companyRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.companyWorkspaceService = companyWorkspaceService;
        this.companyTeamService = companyTeamService;
    }

    @Transactional
    public CreatedInvitationResponse create(Long projectId,
                                            CreateInvitationRequest request,
                                            AuthenticatedUser currentUser) {
        Project project = findProject(projectId);
        assertCanManage(project, currentUser);

        return createInvitation(request.email(), project.getCompanyId(), project, currentUser.userId());
    }

    @Transactional
    public CreatedInvitationResponse createForCurrentCompany(CreateCompanyInvitationRequest request,
                                                             AuthenticatedUser currentUser) {
        CompanyMember manager = companyTeamService.requireManagerMembership(currentUser);
        Project project = null;
        if (request.projectId() != null) {
            project = findProject(request.projectId());
            if (!project.getCompanyId().equals(manager.getCompanyId())) {
                throw new InvitationForbiddenException("The selected project belongs to another company");
            }
        }
        return createInvitation(request.email(), manager.getCompanyId(), project, currentUser.userId());
    }

    @Transactional(readOnly = true)
    public InvitationResponse getPending(String token) {
        Invitation invitation = findPending(token);
        Project project = invitation.getProjectId() == null ? null : findProject(invitation.getProjectId());
        return toResponse(invitation, project);
    }

    @Transactional
    public InvitationResponse accept(String token, AuthenticatedUser currentUser) {
        Invitation invitation = findPending(token);
        if (currentUser.role() != Role.WORKER) {
            throw new InvitationForbiddenException("Only worker accounts can accept worker invitations");
        }
        if (!normalizeEmail(currentUser.email()).equals(invitation.getEmail())) {
            throw new InvitationForbiddenException("This invitation was issued for another email address");
        }

        Project project = invitation.getProjectId() == null ? null : findProject(invitation.getProjectId());
        companyWorkspaceService.ensureMember(invitation.getCompanyId(), currentUser.userId(), CompanyRole.WORKER);
        if (project != null) {
            projectMemberRepository.findByProjectIdAndUserId(project.getId(), currentUser.userId())
                    .orElseGet(() -> projectMemberRepository.save(
                            new ProjectMember(project.getId(), currentUser.userId())
                    ));
        }
        invitation.accept(currentUser.userId());
        invitationRepository.saveAndFlush(invitation);
        return toResponse(invitation, project);
    }

    private Invitation findPending(String token) {
        Invitation invitation = invitationRepository.findByTokenHash(hashToken(token))
                .orElseThrow(InvitationNotFoundException::new);
        if (invitation.getStatus() != InvitationStatus.PENDING
                || !invitation.getExpiresAt().isAfter(Instant.now())) {
            throw new InvitationNotFoundException();
        }
        return invitation;
    }

    private InvitationResponse toResponse(Invitation invitation, Project project) {
        Company company = companyRepository.findById(invitation.getCompanyId())
                .orElseThrow(InvitationNotFoundException::new);
        return new InvitationResponse(
                invitation.getId(),
                invitation.getEmail(),
                invitation.getCompanyId(),
                company.getName(),
                invitation.getProjectId(),
                project == null ? null : project.getName(),
                invitation.getStatus(),
                invitation.getExpiresAt()
        );
    }

    private void assertCanManage(Project project, AuthenticatedUser currentUser) {
        Role role = currentUser.role();
        if (role == Role.ADMIN || role == Role.HEAD_MANAGER) {
            return;
        }
        if (role == Role.MANAGER && project.getManagerUserId().equals(currentUser.userId())) {
            return;
        }
        throw new InvitationForbiddenException("You are not allowed to invite workers to this project");
    }

    private CreatedInvitationResponse createInvitation(String email,
                                                       Long companyId,
                                                       Project project,
                                                       Long invitedBy) {
        String token = generateToken();
        Invitation invitation = invitationRepository.save(new Invitation(
                hashToken(token),
                normalizeEmail(email),
                companyId,
                project == null ? null : project.getId(),
                invitedBy,
                Instant.now().plus(INVITATION_TTL_DAYS, ChronoUnit.DAYS)
        ));
        return new CreatedInvitationResponse(toResponse(invitation, project), token);
    }

    private Project findProject(Long projectId) {
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ProjectNotFoundException(projectId));
    }

    private String generateToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
