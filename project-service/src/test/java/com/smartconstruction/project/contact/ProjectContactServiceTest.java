package com.smartconstruction.project.contact;

import com.smartconstruction.project.project.Project;
import com.smartconstruction.project.project.ProjectRepository;
import com.smartconstruction.project.project.ProjectStatus;
import com.smartconstruction.security.AuthenticatedUser;
import com.smartconstruction.security.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProjectContactServiceTest {

    private static final Long PROJECT_ID = 7L;
    private static final Long MANAGER_ID = 42L;

    @Mock
    private ProjectContactRepository contactRepository;

    @Mock
    private ProjectRepository projectRepository;

    private ProjectContactService service;
    private Project project;
    private AuthenticatedUser manager;

    @BeforeEach
    void setUp() {
        service = new ProjectContactService(contactRepository, projectRepository);
        project = new Project("Test project", null, null, ProjectStatus.IN_PROGRESS,
                MANAGER_ID, MANAGER_ID, 3L);
        manager = new AuthenticatedUser(MANAGER_ID, "manager@example.com", "Manager", Role.MANAGER);
        when(projectRepository.findById(PROJECT_ID)).thenReturn(Optional.of(project));
    }

    @Test
    void makesFirstContactPrimaryAutomatically() {
        ProjectContactRequest request = request("CLIENT@Example.com", false);
        when(contactRepository.existsByProjectIdAndEmailIgnoreCase(PROJECT_ID, "client@example.com"))
                .thenReturn(false);
        when(contactRepository.existsByProjectId(PROJECT_ID)).thenReturn(false);
        when(contactRepository.save(org.mockito.ArgumentMatchers.any(ProjectContact.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ProjectContactResponse response = service.create(PROJECT_ID, request, manager);

        assertThat(response.primary()).isTrue();
        assertThat(response.email()).isEqualTo("client@example.com");
        verify(contactRepository).clearPrimary(PROJECT_ID);
    }

    @Test
    void movesPrimaryFlagWhenContactIsUpdated() {
        ProjectContact contact = contact("billing@example.com", false);
        when(contactRepository.findByIdAndProjectId(11L, PROJECT_ID)).thenReturn(Optional.of(contact));
        when(contactRepository.existsByProjectIdAndEmailIgnoreCaseAndIdNot(
                PROJECT_ID, "billing@example.com", 11L)).thenReturn(false);
        when(contactRepository.saveAndFlush(contact)).thenReturn(contact);

        ProjectContactResponse response = service.update(
                PROJECT_ID, 11L, request("billing@example.com", true), manager);

        assertThat(response.primary()).isTrue();
        verify(contactRepository).clearPrimaryExcept(PROJECT_ID, 11L);
    }

    @Test
    void promotesAnotherContactAfterPrimaryIsDeleted() {
        ProjectContact primary = contact("primary@example.com", true);
        ProjectContact fallback = contact("fallback@example.com", false);
        when(contactRepository.findByIdAndProjectId(11L, PROJECT_ID)).thenReturn(Optional.of(primary));
        when(contactRepository.findFirstByProjectIdOrderByCreatedAtAsc(PROJECT_ID))
                .thenReturn(Optional.of(fallback));

        service.delete(PROJECT_ID, 11L, manager);

        assertThat(fallback.isPrimaryContact()).isTrue();
        verify(contactRepository).delete(primary);
        verify(contactRepository).flush();
    }

    @Test
    void keepsOnlyContactPrimaryWhenUserTriesToUnsetIt() {
        ProjectContact contact = contact("only@example.com", true);
        when(contactRepository.findByIdAndProjectId(11L, PROJECT_ID)).thenReturn(Optional.of(contact));
        when(contactRepository.existsByProjectIdAndEmailIgnoreCaseAndIdNot(
                PROJECT_ID, "only@example.com", 11L)).thenReturn(false);
        when(contactRepository.saveAndFlush(contact)).thenReturn(contact);
        when(contactRepository.findFirstByProjectIdAndIdNotOrderByCreatedAtAsc(PROJECT_ID, 11L))
                .thenReturn(Optional.empty());

        ProjectContactResponse response = service.update(
                PROJECT_ID, 11L, request("only@example.com", false), manager);

        assertThat(response.primary()).isTrue();
    }

    @Test
    void rejectsDuplicateEmailWithinProject() {
        ProjectContactRequest request = request("client@example.com", false);
        when(contactRepository.existsByProjectIdAndEmailIgnoreCase(PROJECT_ID, "client@example.com"))
                .thenReturn(true);

        assertThatThrownBy(() -> service.create(PROJECT_ID, request, manager))
                .isInstanceOf(ProjectContactConflictException.class);
    }

    @Test
    void doesNotExposeContactsToWorker() {
        AuthenticatedUser worker = new AuthenticatedUser(99L, "worker@example.com", "Worker", Role.WORKER);

        assertThatThrownBy(() -> service.list(PROJECT_ID, worker))
                .isInstanceOf(ProjectContactForbiddenException.class);
    }

    private ProjectContactRequest request(String email, boolean primary) {
        return new ProjectContactRequest(
                "Test contact", "Test company", email, "+1 604 555 0101",
                ProjectContactType.CLIENT, primary
        );
    }

    private ProjectContact contact(String email, boolean primary) {
        return new ProjectContact(
                PROJECT_ID, "Test contact", null, email, null,
                ProjectContactType.CLIENT, primary
        );
    }
}
