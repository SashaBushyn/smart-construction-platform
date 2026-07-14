package com.smartconstruction.project.member;

import com.smartconstruction.project.company.CompanyRole;
import com.smartconstruction.project.company.CompanyWorkspaceService;
import com.smartconstruction.project.project.Project;
import com.smartconstruction.project.project.ProjectNotFoundException;
import com.smartconstruction.project.project.ProjectRepository;
import com.smartconstruction.security.AuthenticatedUser;
import com.smartconstruction.security.Role;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class ProjectMemberService {

    private final ProjectMemberRepository memberRepository;
    private final ProjectRepository projectRepository;
    private final CompanyWorkspaceService companyWorkspaceService;

    public ProjectMemberService(ProjectMemberRepository memberRepository,
                                ProjectRepository projectRepository,
                                CompanyWorkspaceService companyWorkspaceService) {
        this.memberRepository = memberRepository;
        this.projectRepository = projectRepository;
        this.companyWorkspaceService = companyWorkspaceService;
    }

    @Transactional(readOnly = true)
    public List<ProjectMemberResponse> list(Long projectId) {
        ensureProjectExists(projectId);
        return memberRepository.findByProjectIdOrderByCreatedAtAsc(projectId).stream()
                .map(ProjectMemberResponse::from)
                .toList();
    }

    @Transactional
    public ProjectMemberResponse add(Long projectId, Long userId, AuthenticatedUser currentUser) {
        Project project = findProjectOrThrow(projectId);
        assertCanManage(project, currentUser);
        companyWorkspaceService.ensureMember(project.getCompanyId(), userId, CompanyRole.WORKER);
        // Ідемпотентно: якщо вже учасник - повертаємо наявний запис
        return memberRepository.findByProjectIdAndUserId(projectId, userId)
                .map(ProjectMemberResponse::from)
                .orElseGet(() -> ProjectMemberResponse.from(
                        memberRepository.save(new ProjectMember(projectId, userId))));
    }

    @Transactional
    public void remove(Long projectId, Long userId, AuthenticatedUser currentUser) {
        Project project = findProjectOrThrow(projectId);
        assertCanManage(project, currentUser);
        memberRepository.deleteByProjectIdAndUserId(projectId, userId);
    }

    // Керувати учасниками можуть ADMIN/HEAD_MANAGER (будь-який проєкт) і MANAGER (лише свій).
    private void assertCanManage(Project project, AuthenticatedUser currentUser) {
        Role role = currentUser.role();
        if (role == Role.ADMIN || role == Role.HEAD_MANAGER) {
            return;
        }
        if (role == Role.MANAGER && project.getManagerUserId().equals(currentUser.userId())) {
            return;
        }
        throw new MemberForbiddenException();
    }

    private Project findProjectOrThrow(Long projectId) {
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ProjectNotFoundException(projectId));
    }

    private void ensureProjectExists(Long projectId) {
        if (!projectRepository.existsById(projectId)) {
            throw new ProjectNotFoundException(projectId);
        }
    }
}
