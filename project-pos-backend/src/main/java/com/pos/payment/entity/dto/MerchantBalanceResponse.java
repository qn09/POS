package com.pos.payment.entity.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class MerchantBalanceResponse {
    private Long merchantId;
    private String merchantName;
    private BigDecimal balance;
    private BigDecimal balanceFreezing;
    private BigDecimal balancePending;
    private String currency;
    private Integer status;
}
