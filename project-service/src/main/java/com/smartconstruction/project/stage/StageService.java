package com.smartconstruction.project.stage;

import com.smartconstruction.project.project.ProjectNotFoundException;
import com.smartconstruction.project.project.ProjectRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class StageService {

    private final StageRepository stageRepository;
    private final ProjectRepository projectRepository;

    public StageService(StageRepository stageRepository, ProjectRepository projectRepository) {
        this.stageRepository = stageRepository;
        this.projectRepository = projectRepository;
    }

    @Transactional
    public StageResponse create(Long projectId, CreateStageRequest request) {
        requireProjectExists(projectId);
        validateDateRanges(
                request.plannedStartDate(),
                request.plannedEndDate(),
                request.actualStartDate(),
                request.actualEndDate()
        );
        int nextStageOrder = stageRepository.findMaxStageOrderByProjectId(projectId) + 1;

        Stage stage = new Stage(
                projectId,
                request.name(),
                nextStageOrder,
                request.status(),
                request.plannedStartDate(),
                request.plannedEndDate(),
                request.actualStartDate(),
                request.actualEndDate()
        );

        return StageResponse.from(stageRepository.save(stage));
    }

    @Transactional(readOnly = true)
    public StageResponse getById(Long projectId, Long stageId) {
        return StageResponse.from(findScopedOrThrow(projectId, stageId));
    }

    @Transactional(readOnly = true)
    public List<StageResponse> listByProject(Long projectId) {
        requireProjectExists(projectId);

        return stageRepository.findByProjectIdOrderByStageOrderAsc(projectId).stream()
                .map(StageResponse::from)
                .toList();
    }

    @Transactional
    public StageResponse update(Long projectId, Long stageId, UpdateStageRequest request) {
        Stage stage = findScopedOrThrow(projectId, stageId);
        validateDateRanges(
                request.plannedStartDate(),
                request.plannedEndDate(),
                request.actualStartDate(),
                request.actualEndDate()
        );
        stage.setName(request.name());
        stage.setStatus(request.status());
        stage.setPlannedStartDate(request.plannedStartDate());
        stage.setPlannedEndDate(request.plannedEndDate());
        stage.setActualStartDate(request.actualStartDate());
        stage.setActualEndDate(request.actualEndDate());

        return StageResponse.from(stageRepository.saveAndFlush(stage));
    }

    @Transactional
    public void delete(Long projectId, Long stageId) {
        Stage stage = findScopedOrThrow(projectId, stageId);
        stageRepository.delete(stage);
    }

    private void requireProjectExists(Long projectId) {
        if (!projectRepository.existsById(projectId)) {
            throw new ProjectNotFoundException(projectId);
        }
    }

    private Stage findScopedOrThrow(Long projectId, Long stageId) {
        return stageRepository.findById(stageId)
                .filter(stage -> stage.getProjectId().equals(projectId))
                .orElseThrow(() -> new StageNotFoundException(stageId));
    }

    private void validateDateRanges(LocalDate plannedStartDate,
                                    LocalDate plannedEndDate,
                                    LocalDate actualStartDate,
                                    LocalDate actualEndDate) {
        if (plannedStartDate != null && plannedEndDate != null && plannedStartDate.isAfter(plannedEndDate)) {
            throw new InvalidStageDatesException("Planned start date cannot be later than planned end date");
        }
        if (actualStartDate != null && actualEndDate != null && actualStartDate.isAfter(actualEndDate)) {
            throw new InvalidStageDatesException("Actual start date cannot be later than actual end date");
        }
    }
}
