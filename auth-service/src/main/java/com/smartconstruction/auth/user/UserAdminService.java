package com.smartconstruction.auth.user;

import com.smartconstruction.security.Role;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class UserAdminService {

    private final UserRepository userRepository;

    public UserAdminService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<UserSummaryResponse> listUsers() {
        return userRepository.findAll(Sort.by(Sort.Direction.ASC, "id")).stream()
                .map(UserSummaryResponse::from)
                .toList();
    }

    // Кандидати на менеджера проєкту: користувачі з роллю MANAGER або HEAD_MANAGER.
    // Використовується для dropdown-а зміни менеджера (Таска #29).
    @Transactional(readOnly = true)
    public List<ManagerOptionResponse> listManagerCandidates() {
        return userRepository.findByRoleInOrderByFullNameAsc(Set.of(Role.MANAGER, Role.HEAD_MANAGER)).stream()
                .map(ManagerOptionResponse::from)
                .toList();
    }

    // Полегшений довідник усіх користувачів (id, fullName, role) для резолву імен
    // виконавців та вибору учасників проєкту. Доступний будь-якому автентифікованому.
    @Transactional(readOnly = true)
    public List<ManagerOptionResponse> listBasic() {
        return userRepository.findAll(Sort.by(Sort.Direction.ASC, "fullName")).stream()
                .map(ManagerOptionResponse::from)
                .toList();
    }

    @Transactional
    public UserSummaryResponse assignRole(Long userId, Role role) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));
        user.setRole(role);
        return UserSummaryResponse.from(userRepository.saveAndFlush(user));
    }
}
