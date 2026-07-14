package com.smartconstruction.auth.user;

import com.smartconstruction.security.Role;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);

    Optional<User> findByEmail(String email);

    List<User> findByRoleInOrderByFullNameAsc(Collection<Role> roles);

    List<User> findByIdInAndRoleAndEnabledTrueOrderByFullNameAsc(Collection<Long> ids, Role role);

    List<User> findByIdInOrderByFullNameAsc(Collection<Long> ids);
}
