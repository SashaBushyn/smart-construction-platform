package com.smartconstruction.task.timelog;

// Підсумок витраченого часу поточного користувача (у хвилинах).
public record TimeSummaryResponse(
        long todayMinutes,
        long weekMinutes,
        long monthMinutes
) {
}
