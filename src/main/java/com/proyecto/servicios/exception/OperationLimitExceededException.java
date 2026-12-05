package com.proyecto.servicios.exception;

public class OperationLimitExceededException extends RuntimeException {
    public OperationLimitExceededException(String message) {
        super(message);
    }
}
