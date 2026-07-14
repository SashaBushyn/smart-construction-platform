package com.smartconstruction.project.stage;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface StageRepository extends JpaRepository<Stage, Long> {

    List<Stage> findByProjectIdOrderByStageOrderAsc(Long projectId);

    @Query("select coalesce(max(s.stageOrder), 0) from Stage s where s.projectId = :projectId")
    Integer findMaxStageOrderByProjectId(@Param("projectId") Long projectId);
}
