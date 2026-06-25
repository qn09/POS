package com.pos.payment.service;

import com.pos.payment.config.JwtTokenProvider;
import com.pos.payment.entity.dto.AuthResponse;
import com.pos.payment.entity.dto.LoginRequest;
import com.pos.payment.entity.dto.RegisterRequest;
import com.pos.payment.entity.model.Account;
import com.pos.payment.entity.model.Merchant;
import com.pos.payment.entity.model.Users;
import com.pos.payment.repository.AccountRepository;
import com.pos.payment.repository.MerchantRepository;
import com.pos.payment.repository.UsersRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.UUID;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UsersRepository usersRepository;
    private final MerchantRepository merchantRepository;
    private final AccountRepository accountRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    public AuthService(AuthenticationManager authenticationManager,
                       UsersRepository usersRepository,
                       MerchantRepository merchantRepository,
                       AccountRepository accountRepository,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider tokenProvider) {
        this.authenticationManager = authenticationManager;
        this.usersRepository = usersRepository;
        this.merchantRepository = merchantRepository;
        this.accountRepository = accountRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
    }

    public AuthResponse login(LoginRequest loginRequest) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getUsername(),
                        loginRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        Users user = usersRepository.findByUsername(loginRequest.getUsername())
                .orElseThrow(() -> new RuntimeException("User not found"));

        Merchant merchant = user.getMerchant();

        return new AuthResponse(
                jwt,
                "Bearer",
                user.getUsername(),
                user.getRole(),
                merchant.getId(),
                merchant.getName(),
                merchant.getSecretKey()
        );
    }

    @Transactional
    public AuthResponse register(RegisterRequest registerRequest) {
        // Validate blank fields
        if (registerRequest.getUsername() == null || registerRequest.getUsername().trim().isEmpty()) {
            throw new RuntimeException("Tên đăng nhập không được để trống!");
        }
        if (registerRequest.getPassword() == null || registerRequest.getPassword().trim().isEmpty()) {
            throw new RuntimeException("Mật khẩu không được để trống!");
        }
        if (registerRequest.getFullName() == null || registerRequest.getFullName().trim().isEmpty()) {
            throw new RuntimeException("Họ tên không được để trống!");
        }
        if (registerRequest.getEmail() == null || registerRequest.getEmail().trim().isEmpty()) {
            throw new RuntimeException("Email không được để trống!");
        }
        if (registerRequest.getMerchantName() == null || registerRequest.getMerchantName().trim().isEmpty()) {
            throw new RuntimeException("Tên cửa hàng không được để trống!");
        }
        if (registerRequest.getBusinessRegistrationNumber() == null || registerRequest.getBusinessRegistrationNumber().trim().isEmpty()) {
            throw new RuntimeException("Mã số đăng ký kinh doanh không được để trống!");
        }

        // Validate duplicates
        if (usersRepository.findByUsername(registerRequest.getUsername().trim()).isPresent()) {
            throw new RuntimeException("Tên đăng nhập đã tồn tại!");
        }

        if (merchantRepository.findByEmail(registerRequest.getEmail().trim()).isPresent()) {
            throw new RuntimeException("Email đã được đăng ký!");
        }

        if (merchantRepository.findByBusinessRegistrationNumber(registerRequest.getBusinessRegistrationNumber().trim()).isPresent()) {
            throw new RuntimeException("Mã số đăng ký kinh doanh đã được đăng ký!");
        }

        // 1. Create Merchant
        Merchant merchant = new Merchant();
        merchant.setName(registerRequest.getMerchantName());
        merchant.setBusinessRegistrationNumber(registerRequest.getBusinessRegistrationNumber());
        merchant.setEmail(registerRequest.getEmail());
        // Generate a secure secret key for checksum signatures
        merchant.setSecretKey(UUID.randomUUID().toString().replace("-", ""));
        merchant.setStatus(2); // 2 = ACTIVE
        merchant = merchantRepository.save(merchant);

        // 2. Create Account (Wallet) for the Merchant
        Account account = new Account();
        account.setMerchant(merchant);
        account.setBalance(BigDecimal.ZERO);
        account.setBalanceFreezing(BigDecimal.ZERO);
        account.setBalancePending(BigDecimal.ZERO);
        account.setCurrency("VND");
        accountRepository.save(account);

        // 3. Create Users login account
        Users user = new Users();
        user.setMerchant(merchant);
        user.setUsername(registerRequest.getUsername());
        user.setPassword(passwordEncoder.encode(registerRequest.getPassword()));
        user.setFullName(registerRequest.getFullName());
        user.setRole("ROLE_MERCHANT");
        user.setStatus(1); // 1 = ACTIVE user account
        usersRepository.save(user);

        // 4. Authenticate and return AuthResponse
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        registerRequest.getUsername(),
                        registerRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        return new AuthResponse(
                jwt,
                "Bearer",
                user.getUsername(),
                user.getRole(),
                merchant.getId(),
                merchant.getName(),
                merchant.getSecretKey()
        );
    }
}
