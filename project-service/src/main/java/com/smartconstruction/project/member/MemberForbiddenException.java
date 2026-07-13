package com.smartconstruction.project.member;

// Кидається, коли користувач не має права керувати учасниками проєкту (→ 403).
public class MemberForbiddenException extends RuntimeException {
    public MemberForbiddenException() {
        super("You are not allowed to manage members of this project");
    }
}
