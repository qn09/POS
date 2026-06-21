package com.pos.payment.entity.dto;

import lombok.Data;

@Data
public class Validate3DSRequest {
    private String orderCode;
    private String transactionId;
}
