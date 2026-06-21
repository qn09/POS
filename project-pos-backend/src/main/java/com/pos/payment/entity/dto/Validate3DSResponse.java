package com.pos.payment.entity.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class Validate3DSResponse {
    private String orderCode;
    private Integer status;
    private BigDecimal amount;
    private String authorizationCode;
    private LocalDateTime timePaid;
}
