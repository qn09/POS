package com.pos.payment.entity.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class EnrollmentResponse {
    private String decision; // ACCEPT, CHALLENGE
    private String responseCode;
    private String transactionId;
    private String acsURL;
    private String paReq;
}
