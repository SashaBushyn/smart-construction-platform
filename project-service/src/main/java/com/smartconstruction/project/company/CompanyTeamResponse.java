package com.smartconstruction.project.company;

import java.util.List;

public record CompanyTeamResponse(
        Long companyId,
        String companyName,
        CompanyType companyType,
        long activeSeats,
        Integer seatLimit,
        Integer remainingSeats,
        List<CompanyTeamMemberResponse> members
) {
}
