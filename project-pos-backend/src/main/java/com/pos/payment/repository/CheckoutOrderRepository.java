package com.pos.payment.repository;

import com.pos.payment.entity.model.CheckoutOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface CheckoutOrderRepository extends JpaRepository<CheckoutOrder, Long> {
    Optional<CheckoutOrder> findByOrderCode(String orderCode);
    List<CheckoutOrder> findByMerchantIdOrderByTimeCreatedDesc(Long merchantId);
}
