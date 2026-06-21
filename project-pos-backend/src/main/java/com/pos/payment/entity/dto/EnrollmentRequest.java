package com.pos.payment.entity.dto;

import lombok.Data;

@Data
public class EnrollmentRequest {
    private String orderCode;
    private String cardNumber;
    private String cardHolderName;
    private String expirationMonth;
    private String expirationYear;
    private String cvv;
}
