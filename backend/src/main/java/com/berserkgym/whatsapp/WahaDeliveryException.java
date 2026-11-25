package com.berserkgym.whatsapp;

public class WahaDeliveryException extends RuntimeException {

    private final boolean transientFailure;
    private final String errorCode;

    public WahaDeliveryException(boolean transientFailure, String errorCode) {
        super(errorCode);
        this.transientFailure = transientFailure;
        this.errorCode = errorCode;
    }

    public boolean isTransientFailure() {
        return transientFailure;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
