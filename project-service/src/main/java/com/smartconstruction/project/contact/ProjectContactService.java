package com.smartconstruction.project.contact;

import com.smartconstruction.project.project.Project;
import com.smartconstruction.project.project.ProjectNotFoundException;
import com.smartconstruction.project.project.ProjectRepository;
import com.smartconstruction.security.AuthenticatedUser;
import com.smartconstruction.security.Role;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
public class ProjectContactService {

    private final ProjectContactRepository contactRepository;
    private final ProjectRepository projectRepository;

    public ProjectContactService(ProjectContactRepository contactRepository,
                                 ProjectRepository projectRepository) {
        this.contactRepository = contactRepository;
        this.projectRepository = projectRepository;
    }

    @Transactional(readOnly = true)
    public List<ProjectContactResponse> list(Long projectId, AuthenticatedUser currentUser) {
        Project project = findProject(projectId);
        assertCanManage(project, currentUser);
        return contactRepository.findByProjectIdOrderByPrimaryContactDescNameAsc(projectId).stream()
                .map(ProjectContactResponse::from)
                .toList();
    }

    @Transactional
    public ProjectContactResponse create(Long projectId, ProjectContactRequest request,
                                         AuthenticatedUser currentUser) {
        Project project = findProject(projectId);
        assertCanManage(project, currentUser);
        String email = normalizeEmail(request.email());
        if (contactRepository.existsByProjectIdAndEmailIgnoreCase(projectId, email)) {
            throw new ProjectContactConflictException(email);
        }

        boolean primary = request.primary() || !contactRepository.existsByProjectId(projectId);
        if (primary) {
            contactRepository.clearPrimary(projectId);
        }
        ProjectContact contact = new ProjectContact(
                projectId,
                request.name().trim(),
                normalizeNullable(request.companyName()),
                email,
                normalizeNullable(request.phone()),
                request.type(),
                primary
        );
        return ProjectContactResponse.from(contactRepository.save(contact));
    }

    @Transactional
    public ProjectContactResponse update(Long projectId, Long contactId, ProjectContactRequest request,
                                         AuthenticatedUser currentUser) {
        Project project = findProject(projectId);
        assertCanManage(project, currentUser);
        ProjectContact contact = findContact(projectId, contactId);
        String email = normalizeEmail(request.email());
        if (contactRepository.existsByProjectIdAndEmailIgnoreCaseAndIdNot(projectId, email, contactId)) {
            throw new ProjectContactConflictException(email);
        }

        boolean wasPrimary = contact.isPrimaryContact();
        if (request.primary()) {
            contactRepository.clearPrimaryExcept(projectId, contactId);
        }
        contact.update(
                request.name().trim(),
                normalizeNullable(request.companyName()),
                email,
                normalizeNullable(request.phone()),
                request.type(),
                request.primary()
        );
        ProjectContact saved = contactRepository.saveAndFlush(contact);

        if (wasPrimary && !request.primary()) {
            ProjectContact fallback = contactRepository
                    .findFirstByProjectIdAndIdNotOrderByCreatedAtAsc(projectId, contactId)
                    .orElse(null);
            if (fallback != null) {
                fallback.makePrimary();
            } else {
                saved.makePrimary();
                saved = contactRepository.saveAndFlush(saved);
            }
        }
        return ProjectContactResponse.from(saved);
    }

    @Transactional
    public void delete(Long projectId, Long contactId, AuthenticatedUser currentUser) {
        Project project = findProject(projectId);
        assertCanManage(project, currentUser);
        ProjectContact contact = findContact(projectId, contactId);
        boolean wasPrimary = contact.isPrimaryContact();
        contactRepository.delete(contact);
        contactRepository.flush();
        if (wasPrimary) {
            contactRepository.findFirstByProjectIdOrderByCreatedAtAsc(projectId)
                    .ifPresent(ProjectContact::makePrimary);
        }
    }

    private void assertCanManage(Project project, AuthenticatedUser currentUser) {
        Role role = currentUser.role();
        if (role == Role.ADMIN || role == Role.HEAD_MANAGER) {
            return;
        }
        if (role == Role.MANAGER && project.getManagerUserId().equals(currentUser.userId())) {
            return;
        }
        throw new ProjectContactForbiddenException();
    }

    private Project findProject(Long projectId) {
        return projectRepository.findById(projectId)
                .orElseThrow(() -> new ProjectNotFoundException(projectId));
    }

    private ProjectContact findContact(Long projectId, Long contactId) {
        return contactRepository.findByIdAndProjectId(contactId, projectId)
                .orElseThrow(() -> new ProjectContactNotFoundException(contactId));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeNullable(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
