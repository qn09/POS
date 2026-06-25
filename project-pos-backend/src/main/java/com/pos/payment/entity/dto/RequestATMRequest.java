package com.pos.payment.entity.dto;

import lombok.Data;

@Data
public class RequestATMRequest {
    private String orderCode;
    private String accountNumber;
    private String accountName;
    private String month;
    private String year;
}
