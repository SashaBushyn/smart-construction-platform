package com.smartconstruction.project.member;

import java.time.Instant;

public record ProjectMemberResponse(
        Long id,
        Long userId,
        Instant createdAt
) {
    public static ProjectMemberResponse from(ProjectMember member) {
        return new ProjectMemberResponse(member.getId(), member.getUserId(), member.getCreatedAt());
    }
}
