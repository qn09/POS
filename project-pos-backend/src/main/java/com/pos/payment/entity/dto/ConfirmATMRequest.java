package com.pos.payment.entity.dto;

import lombok.Data;
import java.util.Map;

@Data
public class ConfirmATMRequest {
    private String orderCode;
    private String transactionId;
    private Map<String, Object> paymentResult;
}
