package com.smartconstruction.project.stage;

public class StageNotFoundException extends RuntimeException {

    public StageNotFoundException(Long id) {
        super("Stage with id " + id + " not found");
    }
}
