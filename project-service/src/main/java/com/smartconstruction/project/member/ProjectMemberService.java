package com.smartconstruction.project.member;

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
    public List<ProjectMemberResponse> list(Long projectId, AuthenticatedUser currentUser) {
        Project project = findProjectOrThrow(projectId);
        assertCanView(project, currentUser);
        return memberRepository.findByProjectIdOrderByCreatedAtAsc(projectId).stream()
                .map(ProjectMemberResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AvailableWorkerResponse> listAvailableWorkers(Long projectId, AuthenticatedUser currentUser) {
        Project project = findProjectOrThrow(projectId);
        assertCanManage(project, currentUser);
        return companyWorkspaceService.listActiveWorkerIds(project.getCompanyId()).stream()
                .map(AvailableWorkerResponse::new)
                .toList();
    }

    @Transactional
    public ProjectMemberResponse add(Long projectId, Long userId, AuthenticatedUser currentUser) {
        Project project = findProjectOrThrow(projectId);
        assertCanManage(project, currentUser);
        if (!companyWorkspaceService.isActiveWorker(project.getCompanyId(), userId)) {
            throw new InvalidCompanyMemberException(userId);
        }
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

    private void assertCanView(Project project, AuthenticatedUser currentUser) {
        Role role = currentUser.role();
        if (role == Role.ADMIN || role == Role.HEAD_MANAGER) {
            return;
        }
        if (role == Role.MANAGER && project.getManagerUserId().equals(currentUser.userId())) {
            return;
        }
        if (role == Role.WORKER
                && memberRepository.existsByProjectIdAndUserId(project.getId(), currentUser.userId())) {
            return;
        }
        throw new MemberForbiddenException();
    }

    private Project findProjectOrThrow(Long projectId) {
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ProjectNotFoundException(projectId));
    }

}
