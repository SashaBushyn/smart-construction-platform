package com.smartconstruction.project.company;

public class CompanyDirectoryUnavailableException extends RuntimeException {

    public CompanyDirectoryUnavailableException(Throwable cause) {
        super("User directory is temporarily unavailable", cause);
    }
}
