package com.pos.payment.config;

import com.pos.payment.entity.model.Account;
import com.pos.payment.entity.model.Merchant;
import com.pos.payment.entity.model.Users;
import com.pos.payment.repository.AccountRepository;
import com.pos.payment.repository.MerchantRepository;
import com.pos.payment.repository.UsersRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.UUID;

@Component
public class DatabaseSeeder implements CommandLineRunner {

    private final MerchantRepository merchantRepository;
    private final AccountRepository accountRepository;
    private final UsersRepository usersRepository;
    private final PasswordEncoder passwordEncoder;

    public DatabaseSeeder(MerchantRepository merchantRepository,
                          AccountRepository accountRepository,
                          UsersRepository usersRepository,
                          PasswordEncoder passwordEncoder) {
        this.merchantRepository = merchantRepository;
        this.accountRepository = accountRepository;
        this.usersRepository = usersRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        if (merchantRepository.findByBusinessRegistrationNumber("ADMIN_SYSTEM").isEmpty()) {
            // Seed Admin Merchant
            Merchant adminMerchant = new Merchant();
            adminMerchant.setName("Cổng Thanh Toán Admin");
            adminMerchant.setBusinessRegistrationNumber("ADMIN_SYSTEM");
            adminMerchant.setEmail("admin@payment.com");
            adminMerchant.setSecretKey(UUID.randomUUID().toString().replace("-", ""));
            adminMerchant.setStatus(2); // ACTIVE
            adminMerchant = merchantRepository.save(adminMerchant);

            // Seed Admin Account Wallet
            Account adminAccount = new Account();
            adminAccount.setMerchant(adminMerchant);
            adminAccount.setBalance(new BigDecimal("1000000000000.00")); // 1 Trillion
            adminAccount.setBalanceFreezing(BigDecimal.ZERO);
            adminAccount.setBalancePending(BigDecimal.ZERO);
            adminAccount.setCurrency("VND");
            accountRepository.save(adminAccount);

            // Seed Admin User
            Users adminUser = new Users();
            adminUser.setMerchant(adminMerchant);
            adminUser.setUsername("admin");
            adminUser.setPassword(passwordEncoder.encode("admin123"));
            adminUser.setFullName("Administrator");
            adminUser.setRole("ROLE_ADMIN");
            adminUser.setStatus(1); // ACTIVE
            usersRepository.save(adminUser);

            System.out.println(">>> Database seeded: Admin merchant and user 'admin' created successfully!");
        }
    }
}
