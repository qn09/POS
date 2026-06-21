package com.pos.payment.config;

import com.pos.payment.entity.model.Users;
import com.pos.payment.repository.UsersRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class AuthenticationFacade {

    private final UsersRepository usersRepository;

    public AuthenticationFacade(UsersRepository usersRepository) {
        this.usersRepository = usersRepository;
    }

    /**
     * Lấy thông tin đối tượng Users (Entity) đang đăng nhập từ SecurityContext.
     *
     * @return Users đối tượng người dùng hiện tại, hoặc null nếu chưa xác thực.
     */
    public Users getUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated() 
                || "anonymousUser".equals(authentication.getPrincipal())) {
            return null;
        }
        
        String username = authentication.getName();
        return usersRepository.findByUsername(username).orElse(null);
    }
}
