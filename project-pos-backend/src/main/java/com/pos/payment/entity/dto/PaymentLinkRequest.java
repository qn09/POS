package com.pos.payment.entity.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class PaymentLinkRequest {
    private BigDecimal amount;
    private String orderCode;
    private String description;
    private String returnUrl;
    private String cancelUrl;
    private String checksum;
}
