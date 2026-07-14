package com.smartconstruction.project.project;

import com.smartconstruction.project.company.CompanyRole;
import com.smartconstruction.project.company.CompanyWorkspaceService;
import com.smartconstruction.project.member.ProjectMemberRepository;
import com.smartconstruction.security.AuthenticatedUser;
import com.smartconstruction.security.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final CompanyWorkspaceService companyWorkspaceService;

    public ProjectService(ProjectRepository projectRepository,
                          ProjectMemberRepository projectMemberRepository,
                          CompanyWorkspaceService companyWorkspaceService) {
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.companyWorkspaceService = companyWorkspaceService;
    }

    @Transactional
    public ProjectResponse create(CreateProjectRequest request, AuthenticatedUser currentUser) {
        // Творець стає менеджером проєкту (creator = manager).
        Long me = currentUser.userId();
        Long companyId = companyWorkspaceService.resolveCompanyIdForProjectCreate(currentUser);
        Project project = new Project(
                request.name(),
                request.address(),
                request.customerName(),
                request.status(),
                me,
                me,
                companyId
        );
        companyWorkspaceService.ensureMember(companyId, me, CompanyRole.MANAGER);

        return ProjectResponse.from(projectRepository.save(project));
    }

    @Transactional(readOnly = true)
    public ProjectResponse getById(Long id, AuthenticatedUser currentUser) {
        Project project = findOrThrow(id);
        if (!canSee(project, currentUser)) {
            // Ховаємо існування чужого проєкту від MANAGER/WORKER/CUSTOMER.
            throw new ProjectNotFoundException(id);
        }
        return ProjectResponse.from(project);
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> list(Pageable pageable, AuthenticatedUser currentUser) {
        Page<Project> page = switch (currentUser.role()) {
            case ADMIN, HEAD_MANAGER -> projectRepository.findAll(pageable);
            case MANAGER -> projectRepository.findByManagerUserId(currentUser.userId(), pageable);
            // WORKER бачить проєкти, де він учасник; CUSTOMER - через customer-лінк (пізніше).
            case WORKER -> projectRepository.findByMemberUserId(currentUser.userId(), pageable);
            case CUSTOMER -> Page.empty(pageable);
        };
        return page.map(ProjectResponse::from);
    }

    @Transactional(readOnly = true)
    public ProjectMetricsResponse metrics(AuthenticatedUser currentUser) {
        List<ProjectStatusCount> rows = switch (currentUser.role()) {
            case ADMIN, HEAD_MANAGER -> projectRepository.countGroupedByStatus();
            case MANAGER -> projectRepository.countGroupedByStatusForManager(currentUser.userId());
            case WORKER -> projectRepository.countGroupedByStatusForMember(currentUser.userId());
            case CUSTOMER -> List.of();
        };

        // Усі статуси присутні (0 за замовчуванням), стабільний порядок enum.
        Map<ProjectStatus, Long> byStatus = new EnumMap<>(ProjectStatus.class);
        for (ProjectStatus s : ProjectStatus.values()) {
            byStatus.put(s, 0L);
        }
        long total = 0;
        for (ProjectStatusCount row : rows) {
            byStatus.put(row.getStatus(), row.getCount());
            total += row.getCount();
        }
        return new ProjectMetricsResponse(total, byStatus);
    }

    // Чи має користувач бачити конкретний проєкт.
    private boolean canSee(Project project, AuthenticatedUser currentUser) {
        Role role = currentUser.role();
        if (role == Role.ADMIN || role == Role.HEAD_MANAGER) {
            return true;
        }
        if (role == Role.MANAGER) {
            return project.getManagerUserId().equals(currentUser.userId());
        }
        // WORKER бачить проєкт, якщо він його учасник
        if (role == Role.WORKER) {
            return companyWorkspaceService.isActiveMember(project.getCompanyId(), currentUser.userId())
                    && projectMemberRepository.existsByProjectIdAndUserId(project.getId(), currentUser.userId());
        }
        return false;
    }

    @Transactional
    public ProjectResponse update(Long id, UpdateProjectRequest request) {
        Project project = findOrThrow(id);
        project.setName(request.name());
        project.setAddress(request.address());
        project.setCustomerName(request.customerName());
        project.setStatus(request.status());

        // saveAndFlush - примусовий flush, щоб @PreUpdate встиг оновити updatedAt
        // до того, як ми прочитаємо поле для відповіді (інакше @PreUpdate спрацює
        // лише при коміті транзакції, вже після побудови DTO)
        return ProjectResponse.from(projectRepository.saveAndFlush(project));
    }

    // Передача проєкту іншому менеджеру. Дозвіл (лише ADMIN/HEAD_MANAGER) enforced
    // на рівні SecurityConfig (PATCH matcher), тож тут перевіряємо лише існування проєкту.
    @Transactional
    public ProjectResponse changeManager(Long id, ChangeManagerRequest request) {
        Project project = findOrThrow(id);
        project.setManagerUserId(request.managerUserId());
        companyWorkspaceService.ensureMember(project.getCompanyId(), request.managerUserId(), CompanyRole.MANAGER);
        return ProjectResponse.from(projectRepository.saveAndFlush(project));
    }

    @Transactional
    public void delete(Long id) {
        if (!projectRepository.existsById(id)) {
            throw new ProjectNotFoundException(id);
        }
        projectRepository.deleteById(id);
    }

    private Project findOrThrow(Long id) {
        return projectRepository.findById(id).orElseThrow(() -> new ProjectNotFoundException(id));
    }
}
