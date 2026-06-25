package com.pos.payment.controller;

import com.pos.payment.entity.dto.*;
import com.pos.payment.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/payment-links")
    public ResponseEntity<PaymentLinkResponse> createPaymentLink(@RequestBody PaymentLinkRequest request) {
        return ResponseEntity.ok(paymentService.createPaymentLink(request));
    }

    @GetMapping("/checkout-orders/{orderCode}")
    public ResponseEntity<OrderDetailsResponse> getOrderDetails(@PathVariable String orderCode) {
        return ResponseEntity.ok(paymentService.getOrderDetails(orderCode));
    }

    @PostMapping("/payments/credit/enrollment")
    public ResponseEntity<EnrollmentResponse> check3DSEnrollment(@RequestBody EnrollmentRequest request) {
        return ResponseEntity.ok(paymentService.check3DSEnrollment(request));
    }

    @PostMapping("/payments/credit/validate")
    public ResponseEntity<Validate3DSResponse> validate3DS(@RequestBody Validate3DSRequest request) {
        return ResponseEntity.ok(paymentService.validate3DS(request));
    }

    @PostMapping("/payments/checkout/request-atm")
    public ResponseEntity<EnrollmentResponse> requestATM(@RequestBody RequestATMRequest request) {
        return ResponseEntity.ok(paymentService.requestATM(request));
    }

    @PostMapping("/payments/checkout/confirm-payment-atm")
    public ResponseEntity<Validate3DSResponse> confirmATM(@RequestBody ConfirmATMRequest request) {
        return ResponseEntity.ok(paymentService.confirmATM(request));
    }
}
