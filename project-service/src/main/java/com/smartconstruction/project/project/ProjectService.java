package com.smartconstruction.project.project;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;

    public ProjectService(ProjectRepository projectRepository) {
        this.projectRepository = projectRepository;
    }

    @Transactional
    public ProjectResponse create(CreateProjectRequest request, Long createdBy) {
        Project project = new Project(
                request.name(),
                request.address(),
                request.customerName(),
                request.status(),
                createdBy
        );

        return ProjectResponse.from(projectRepository.save(project));
    }

    @Transactional(readOnly = true)
    public ProjectResponse getById(Long id) {
        return ProjectResponse.from(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> list(Pageable pageable) {
        return projectRepository.findAll(pageable).map(ProjectResponse::from);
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
