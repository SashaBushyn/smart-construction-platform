package com.smartconstruction.task.timelog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface TimeLogRepository extends JpaRepository<TimeLog, Long> {

    List<TimeLog> findTop20ByUserIdOrderByWorkDateDescCreatedAtDesc(Long userId);

    List<TimeLog> findByUserIdAndWorkDateOrderByCreatedAtDesc(Long userId, LocalDate workDate);

    @Query("select coalesce(sum(t.minutes), 0) from TimeLog t "
            + "where t.userId = :userId and t.workDate between :from and :to")
    long sumMinutes(@Param("userId") Long userId,
                    @Param("from") LocalDate from,
                    @Param("to") LocalDate to);
}
