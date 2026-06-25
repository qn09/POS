package com.pos.payment.service;

import com.pos.payment.config.AuthenticationFacade;
import com.pos.payment.entity.dto.CheckoutOrderResponse;
import com.pos.payment.entity.dto.MerchantBalanceResponse;
import com.pos.payment.entity.dto.TransactionResponse;
import com.pos.payment.entity.model.Account;
import com.pos.payment.entity.model.Merchant;
import com.pos.payment.entity.model.Transaction;
import com.pos.payment.entity.model.Users;
import com.pos.payment.entity.model.CheckoutOrder;
import com.pos.payment.repository.AccountRepository;
import com.pos.payment.repository.MerchantRepository;
import com.pos.payment.repository.TransactionRepository;
import com.pos.payment.repository.UsersRepository;
import com.pos.payment.repository.CheckoutOrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class MerchantService {

    private final UsersRepository usersRepository;
    private final MerchantRepository merchantRepository;
    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final CheckoutOrderRepository checkoutOrderRepository;
    private final AuthenticationFacade authenticationFacade;

    public MerchantService(UsersRepository usersRepository,
                           MerchantRepository merchantRepository,
                           AccountRepository accountRepository,
                           TransactionRepository transactionRepository,
                           CheckoutOrderRepository checkoutOrderRepository,
                           AuthenticationFacade authenticationFacade) {
        this.usersRepository = usersRepository;
        this.merchantRepository = merchantRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.checkoutOrderRepository = checkoutOrderRepository;
        this.authenticationFacade = authenticationFacade;
    }

    @Transactional(readOnly = true)
    public MerchantBalanceResponse getBalance() {
        Users user = authenticationFacade.getUser();
        if (user == null) {
            throw new RuntimeException("No authenticated user found in context");
        }
        Merchant merchant = user.getMerchant();
        Account account = accountRepository.findByMerchantId(merchant.getId())
                .orElseThrow(() -> new RuntimeException("Account wallet not found for merchant: " + merchant.getName()));

        return new MerchantBalanceResponse(
                merchant.getId(),
                merchant.getName(),
                account.getBalance(),
                account.getBalanceFreezing(),
                account.getBalancePending(),
                account.getCurrency(),
                merchant.getStatus()
        );
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getRecentTransactions() {
        Users user = authenticationFacade.getUser();
        if (user == null) {
            throw new RuntimeException("No authenticated user found in context");
        }
        Merchant merchant = user.getMerchant();
        List<Transaction> transactions = transactionRepository.findBySenderIdOrReceiverIdOrderByTimeCreatedDesc(
                merchant.getId(), merchant.getId());

        return transactions.stream().map(txn -> {
            String orderCode = txn.getCheckoutOrder() != null ? txn.getCheckoutOrder().getOrderCode() : null;
            return new TransactionResponse(
                    txn.getId(),
                    txn.getTransactionCode(),
                    orderCode,
                    txn.getSender().getId(),
                    txn.getSender().getName(),
                    txn.getReceiver().getId(),
                    txn.getReceiver().getName(),
                    txn.getAmount(),
                    txn.getFee(),
                    txn.getTransactionType(),
                    txn.getStatus(),
                    txn.getTimeCreated()
            );
        }).collect(Collectors.toList());
    }

    @Transactional
    public Merchant activateMerchant(Long merchantId) {
        Merchant merchant = merchantRepository.findById(merchantId)
                .orElseThrow(() -> new RuntimeException("Merchant not found with ID: " + merchantId));
        merchant.setStatus(2); // 2: ACTIVE
        return merchantRepository.save(merchant);
    }

    @Transactional(readOnly = true)
    public List<CheckoutOrderResponse> getMerchantOrders() {
        Users user = authenticationFacade.getUser();
        if (user == null) {
            throw new RuntimeException("No authenticated user found in context");
        }
        Merchant merchant = user.getMerchant();
        List<CheckoutOrder> orders = checkoutOrderRepository.findByMerchantIdOrderByTimeCreatedDesc(merchant.getId());
        return orders.stream().map(order -> new CheckoutOrderResponse(
                order.getOrderCode(),
                order.getAmount(),
                order.getDescription(),
                order.getStatus(),
                order.getTimeLimit(),
                order.getTimeCreated(),
                order.getMethodGroup(),
                order.getPaymentMethod()
        )).collect(Collectors.toList());
    }
}
