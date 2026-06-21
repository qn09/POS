package com.pos.payment.repository;

import com.pos.payment.entity.model.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    Optional<Transaction> findByTransactionCode(String transactionCode);
    List<Transaction> findBySenderIdOrReceiverIdOrderByTimeCreatedDesc(Long senderId, Long receiverId);
}
