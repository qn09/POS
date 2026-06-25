package com.pos.payment.controller;

import com.pos.payment.entity.dto.CheckoutOrderResponse;
import com.pos.payment.entity.dto.MerchantBalanceResponse;
import com.pos.payment.entity.dto.TransactionResponse;
import com.pos.payment.entity.model.Merchant;
import com.pos.payment.service.MerchantService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/v1")
public class MerchantController {

    private final MerchantService merchantService;

    public MerchantController(MerchantService merchantService) {
        this.merchantService = merchantService;
    }

    @GetMapping("/merchants/balance")
    @PreAuthorize("hasAnyRole('MERCHANT', 'ADMIN')")
    public ResponseEntity<MerchantBalanceResponse> getBalance() {
        return ResponseEntity.ok(merchantService.getBalance());
    }

    @GetMapping("/merchants/transactions")
    @PreAuthorize("hasAnyRole('MERCHANT', 'ADMIN')")
    public ResponseEntity<List<TransactionResponse>> getRecentTransactions() {
        return ResponseEntity.ok(merchantService.getRecentTransactions());
    }

    @PostMapping("/admin/merchants/{merchantId}/activate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Merchant> activateMerchant(@PathVariable Long merchantId) {
        return ResponseEntity.ok(merchantService.activateMerchant(merchantId));
    }

    @GetMapping("/merchants/orders")
    @PreAuthorize("hasAnyRole('MERCHANT', 'ADMIN')")
    public ResponseEntity<List<CheckoutOrderResponse>> getMerchantOrders() {
        return ResponseEntity.ok(merchantService.getMerchantOrders());
    }
}
