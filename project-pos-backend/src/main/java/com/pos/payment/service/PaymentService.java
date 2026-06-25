package com.pos.payment.service;

import com.pos.payment.config.AuthenticationFacade;
import com.pos.payment.entity.dto.*;
import com.pos.payment.entity.model.Account;
import com.pos.payment.entity.model.CheckoutOrder;
import com.pos.payment.entity.model.Merchant;
import com.pos.payment.entity.model.PaymentLink;
import com.pos.payment.entity.model.Transaction;
import com.pos.payment.entity.model.Users;
import com.pos.payment.repository.*;
import com.pos.payment.util.ChecksumUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class PaymentService {

    private final CheckoutOrderRepository checkoutOrderRepository;
    private final PaymentLinkRepository paymentLinkRepository;
    private final MerchantRepository merchantRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final AuthenticationFacade authenticationFacade;
    private final TransactionFeeSenderRepository transactionFeeSenderRepository;
    private final TransactionFeeReceiverRepository transactionFeeReceiverRepository;

    public PaymentService(CheckoutOrderRepository checkoutOrderRepository,
                          PaymentLinkRepository paymentLinkRepository,
                          MerchantRepository merchantRepository,
                          AccountRepository accountRepository,
                          TransactionRepository transactionRepository,
                          AuthenticationFacade authenticationFacade,
                          TransactionFeeSenderRepository transactionFeeSenderRepository,
                          TransactionFeeReceiverRepository transactionFeeReceiverRepository) {
        this.checkoutOrderRepository = checkoutOrderRepository;
        this.paymentLinkRepository = paymentLinkRepository;
        this.merchantRepository = merchantRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.authenticationFacade = authenticationFacade;
        this.transactionFeeSenderRepository = transactionFeeSenderRepository;
        this.transactionFeeReceiverRepository = transactionFeeReceiverRepository;
    }

    @Transactional
    public PaymentLinkResponse createPaymentLink(PaymentLinkRequest request) {
        Users user = authenticationFacade.getUser();
        if (user == null) {
            throw new RuntimeException("Unauthorized: No logged-in merchant user found");
        }

        Merchant merchant = user.getMerchant();
        if (merchant == null) {
            throw new RuntimeException("No merchant associated with this user");
        }

        if (merchant.getStatus() != 2) {
            throw new RuntimeException("Merchant account is not active. Please activate it first.");
        }

        // Verify Checksum
        boolean isValidChecksum = ChecksumUtils.verifyChecksum(
                request.getAmount(),
                request.getOrderCode(),
                merchant.getSecretKey(),
                request.getChecksum()
        );

        if (!isValidChecksum) {
            throw new RuntimeException("Invalid checksum signature. Integrity verification failed.");
        }

        if (checkoutOrderRepository.findByOrderCode(request.getOrderCode()).isPresent()) {
            throw new RuntimeException("Order code already exists: " + request.getOrderCode());
        }

        int expHours = request.getExpirationHours() != null ? request.getExpirationHours() : 24;
        LocalDateTime timeLimit = LocalDateTime.now().plusHours(expHours);

        // 1. Create Order
        CheckoutOrder order = new CheckoutOrder();
        order.setOrderCode(request.getOrderCode());
        order.setMerchant(merchant);
        order.setAmount(request.getAmount());
        order.setDescription(request.getDescription());
        order.setStatus(1); // 1 = NEW
        order.setTimeLimit(timeLimit);
        order.setMethodGroup(request.getMethodGroup());
        order.setPaymentMethod(request.getPaymentMethod());
        checkoutOrderRepository.save(order);

        // 2. Create Payment Link URL pointing to our frontend checkout page
        String checkoutUrl = "http://localhost:5173/request/checkout/" + request.getOrderCode();
        
        PaymentLink link = new PaymentLink();
        link.setOrderCode(request.getOrderCode());
        link.setLinkUrl(checkoutUrl);
        link.setStatus(1); // 1 = NEW
        link.setTimeExpired(timeLimit);
        paymentLinkRepository.save(link);

        return new PaymentLinkResponse(
                request.getOrderCode(),
                checkoutUrl,
                timeLimit
        );
    }

    @Transactional(readOnly = true)
    public OrderDetailsResponse getOrderDetails(String orderCode) {
        CheckoutOrder order = checkoutOrderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new RuntimeException("Order not found: " + orderCode));

        return new OrderDetailsResponse(
                order.getOrderCode(),
                order.getAmount(),
                order.getDescription(),
                order.getMerchant().getName(),
                order.getStatus(),
                order.getTimeLimit(),
                order.getMethodGroup(),
                order.getPaymentMethod()
        );
    }

    @Transactional
    public EnrollmentResponse check3DSEnrollment(EnrollmentRequest request) {
        CheckoutOrder order = checkoutOrderRepository.findByOrderCode(request.getOrderCode())
                .orElseThrow(() -> new RuntimeException("Order not found: " + request.getOrderCode()));

        if (order.getStatus() != 1) {
            throw new RuntimeException("Order is in invalid state for payment processing");
        }

        String transactionId = "TXN_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        
        // Find Admin Merchant as sender (source of funds mock)
        Merchant adminMerchant = merchantRepository.findByBusinessRegistrationNumber("ADMIN_SYSTEM")
                .orElseThrow(() -> new RuntimeException("Admin system merchant not found. Seeding failed?"));

        // Calculate transaction fee (e.g. 1.2% flat fee)
        BigDecimal feeRate = new BigDecimal("0.012");
        BigDecimal fee = order.getAmount().multiply(feeRate).setScale(2, RoundingMode.HALF_UP);

        // Create transaction in PENDING state
        Transaction txn = new Transaction();
        txn.setTransactionCode(transactionId);
        txn.setCheckoutOrder(order);
        txn.setSender(adminMerchant);
        txn.setReceiver(order.getMerchant());
        txn.setAmount(order.getAmount());
        txn.setFee(fee);
        txn.setTransactionType(1); // 1 = PAYMENT
        txn.setStatus(1); // 1 = PENDING
        transactionRepository.save(txn);

        // If card starts with 4111, require OTP via Challenge Flow
        if (request.getCardNumber().startsWith("4111")) {
            order.setStatus(2); // 2 = PROCESSING (waiting OTP)
            checkoutOrderRepository.save(order);

            String acsURL = "http://localhost:5173/mock-bank/3ds-verify?orderCode=" + order.getOrderCode() + "&transactionId=" + transactionId;
            return new EnrollmentResponse(
                    "CHALLENGE",
                    "100",
                    transactionId,
                    acsURL,
                    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0eG5JZCI6IiJ9"
            );
        } else {
            // Frictionless Flow: Approve directly
            approvePayment(order, txn);
            return new EnrollmentResponse(
                    "ACCEPT",
                    "100",
                    transactionId,
                    null,
                    null
            );
        }
    }

    @Transactional
    public Validate3DSResponse validate3DS(Validate3DSRequest request) {
        CheckoutOrder order = checkoutOrderRepository.findByOrderCode(request.getOrderCode())
                .orElseThrow(() -> new RuntimeException("Order not found: " + request.getOrderCode()));

        Transaction txn = transactionRepository.findByTransactionCode(request.getTransactionId())
                .orElseThrow(() -> new RuntimeException("Transaction not found: " + request.getTransactionId()));

        if (order.getStatus() != 2 && order.getStatus() != 1) {
            throw new RuntimeException("Order has already been processed or cancelled");
        }

        approvePayment(order, txn);

        String authCode = "AUTH_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return new Validate3DSResponse(
                order.getOrderCode(),
                4, // 4 = SUCCESS
                order.getAmount(),
                authCode,
                LocalDateTime.now()
        );
    }

    private void approvePayment(CheckoutOrder order, Transaction txn) {
        order.setStatus(4); // 4 = SUCCESS
        checkoutOrderRepository.save(order);

        PaymentLink link = paymentLinkRepository.findByOrderCode(order.getOrderCode()).orElse(null);
        if (link != null) {
            link.setStatus(3); // 3 = USED
            paymentLinkRepository.save(link);
        }

        txn.setStatus(4); // 4 = SUCCESS
        transactionRepository.save(txn);

        // Move funds in wallets
        // Subtract amount from Admin System Wallet
        Account adminAccount = accountRepository.findByMerchantId(txn.getSender().getId())
                .orElseThrow(() -> new RuntimeException("Admin account wallet not found"));
        adminAccount.setBalance(adminAccount.getBalance().subtract(txn.getAmount()));
        accountRepository.save(adminAccount);

        // Add (amount - fee) to Merchant Wallet
        Account merchantAccount = accountRepository.findByMerchantId(txn.getReceiver().getId())
                .orElseThrow(() -> new RuntimeException("Merchant account wallet not found"));
        BigDecimal netAmount = txn.getAmount().subtract(txn.getFee());
        merchantAccount.setBalance(merchantAccount.getBalance().add(netAmount));
        accountRepository.save(merchantAccount);
    }

    @Transactional
    public EnrollmentResponse requestATM(RequestATMRequest request) {
        CheckoutOrder order = checkoutOrderRepository.findByOrderCode(request.getOrderCode())
                .orElseThrow(() -> new RuntimeException("Order not found: " + request.getOrderCode()));

        if (order.getStatus() != 1) {
            throw new RuntimeException("Order is in invalid state for payment processing");
        }

        String transactionId = "TXN_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();

        // Find Admin Merchant as sender (representing Napas/Bank pool, which is Merchant ID = 1 in PDF)
        Merchant adminMerchant = merchantRepository.findById(1L)
                .orElseThrow(() -> new RuntimeException("Admin pool merchant with ID 1 not found"));

        // Calculate transaction fee
        // receiverFee = 1.2% flat rate
        // senderFee = 1000.00 VND flat rate
        BigDecimal receiverFee = order.getAmount().multiply(new BigDecimal("0.012")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal senderFee = new BigDecimal("1000.00");

        // UPDATE payment_link SET status = PROCESS (status = 2)
        PaymentLink link = paymentLinkRepository.findByOrderCode(order.getOrderCode()).orElse(null);
        if (link != null) {
            link.setStatus(2); // 2 = PROCESS/PROCESSING
            paymentLinkRepository.save(link);
        }

        // UPDATE checkout_order SET status = PROCESS (status = 2)
        order.setStatus(2); // 2 = PROCESS/PROCESSING
        checkoutOrderRepository.save(order);

        // CREATE and UPDATE transaction SET status = PROCESS (status = 2)
        Transaction txn = new Transaction();
        txn.setTransactionCode(transactionId);
        txn.setCheckoutOrder(order);
        txn.setSender(adminMerchant);
        txn.setReceiver(order.getMerchant());
        txn.setAmount(order.getAmount());
        txn.setFee(receiverFee);
        txn.setTransactionType(1); // 1 = PAYMENT
        txn.setStatus(2); // 2 = PROCESS/PROCESSING
        transactionRepository.save(txn);

        // CREATE and UPDATE transaction_fee_sender SET status = PROCESS
        com.pos.payment.entity.model.TransactionFeeSender feeSender = new com.pos.payment.entity.model.TransactionFeeSender();
        feeSender.setCheckoutOrder(order);
        feeSender.setAmount(senderFee);
        feeSender.setStatus("PROCESS");
        transactionFeeSenderRepository.save(feeSender);

        // CREATE and UPDATE transaction_fee_receiver SET status = PROCESS
        com.pos.payment.entity.model.TransactionFeeReceiver feeReceiver = new com.pos.payment.entity.model.TransactionFeeReceiver();
        feeReceiver.setCheckoutOrder(order);
        feeReceiver.setAmount(receiverFee);
        feeReceiver.setStatus("PROCESS");
        transactionFeeReceiverRepository.save(feeReceiver);

        // Return challenge status and acsURL pointing to mock bank page
        String acsURL = "http://localhost:5173/mock-bank/3ds-verify?orderCode=" + order.getOrderCode() + "&transactionId=" + transactionId;
        return new EnrollmentResponse(
                "CHALLENGE",
                "100",
                transactionId,
                acsURL,
                "ATM_FLOW"
        );
    }

    @Transactional
    public Validate3DSResponse confirmATM(ConfirmATMRequest request) {
        CheckoutOrder order = checkoutOrderRepository.findByOrderCode(request.getOrderCode())
                .orElseThrow(() -> new RuntimeException("Order not found: " + request.getOrderCode()));

        Transaction txn = transactionRepository.findByTransactionCode(request.getTransactionId())
                .orElseThrow(() -> new RuntimeException("Transaction not found: " + request.getTransactionId()));

        if (order.getStatus() != 2) {
            throw new RuntimeException("Order is not in PROCESSING state");
        }

        // 1. UPDATE checkout_order SET status = SUCCESS, timePaid = now
        order.setStatus(4); // 4 = SUCCESS
        checkoutOrderRepository.save(order);

        // 2. UPDATE payment_link SET status = SUCCESS, timeSuccess = now
        PaymentLink link = paymentLinkRepository.findByOrderCode(order.getOrderCode()).orElse(null);
        if (link != null) {
            link.setStatus(3); // 3 = USED / SUCCESS
            paymentLinkRepository.save(link);
        }

        // 3. UPDATE transaction SET status = SUCCESS, timePaid = now
        txn.setStatus(4); // 4 = SUCCESS
        transactionRepository.save(txn);

        // Load fee records
        com.pos.payment.entity.model.TransactionFeeSender feeSender = transactionFeeSenderRepository.findByCheckoutOrderId(order.getId())
                .orElseThrow(() -> new RuntimeException("Sender fee transaction not found"));
        com.pos.payment.entity.model.TransactionFeeReceiver feeReceiver = transactionFeeReceiverRepository.findByCheckoutOrderId(order.getId())
                .orElseThrow(() -> new RuntimeException("Receiver fee transaction not found"));

        // 4. UPDATE transaction_fee_sender SET status = SUCCESS
        feeSender.setStatus("SUCCESS");
        transactionFeeSenderRepository.save(feeSender);

        // 5. UPDATE transaction_fee_receiver SET status = SUCCESS
        feeReceiver.setStatus("SUCCESS");
        transactionFeeReceiverRepository.save(feeReceiver);

        // ===== CHUYỂN TIỀN THẬT =====
        // UPDATE account SET balance = balance - amount WHERE merchant_id = 1 (ADMIN)
        Account adminAccount = accountRepository.findByMerchantId(1L)
                .orElseThrow(() -> new RuntimeException("ADMIN Pool wallet (ID 1) not found"));
        if (adminAccount.getBalance().compareTo(order.getAmount()) < 0) {
            throw new RuntimeException("Insufficient funds in ADMIN Gateway Pool");
        }
        adminAccount.setBalance(adminAccount.getBalance().subtract(order.getAmount()));
        accountRepository.save(adminAccount);

        // UPDATE account SET balance = balance + amount WHERE merchant_id = X (Merchant bán hàng)
        Account merchantAccount = accountRepository.findByMerchantId(order.getMerchant().getId())
                .orElseThrow(() -> new RuntimeException("Merchant wallet (ID " + order.getMerchant().getId() + ") not found"));
        merchantAccount.setBalance(merchantAccount.getBalance().add(order.getAmount()));
        accountRepository.save(merchantAccount);

        // opt [senderFee > 0]
        if (feeSender.getAmount().compareTo(BigDecimal.ZERO) > 0) {
            // UPDATE account SET balance = balance - senderFee WHERE merchant_id = 1
            adminAccount.setBalance(adminAccount.getBalance().subtract(feeSender.getAmount()));
            accountRepository.save(adminAccount);

            // UPDATE account SET balance = balance + senderFee WHERE merchant_id = 2 (FEE)
            Account feeAccount = accountRepository.findByMerchantId(2L)
                    .orElseThrow(() -> new RuntimeException("FEE Account wallet (ID 2) not found"));
            feeAccount.setBalance(feeAccount.getBalance().add(feeSender.getAmount()));
            accountRepository.save(feeAccount);
        }

        // opt [receiverFee > 0]
        if (feeReceiver.getAmount().compareTo(BigDecimal.ZERO) > 0) {
            // UPDATE account SET balance = balance - receiverFee WHERE merchant_id = X
            merchantAccount.setBalance(merchantAccount.getBalance().subtract(feeReceiver.getAmount()));
            accountRepository.save(merchantAccount);

            // UPDATE account SET balance = balance + receiverFee WHERE merchant_id = 2 (FEE)
            Account feeAccount = accountRepository.findByMerchantId(2L)
                    .orElseThrow(() -> new RuntimeException("FEE Account wallet (ID 2) not found"));
            feeAccount.setBalance(feeAccount.getBalance().add(feeReceiver.getAmount()));
            accountRepository.save(feeAccount);
        }

        String authCode = "AUTH_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return new Validate3DSResponse(
                order.getOrderCode(),
                4, // 4 = SUCCESS
                order.getAmount(),
                authCode,
                LocalDateTime.now()
        );
    }
}
