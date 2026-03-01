package com.example.OnlineVehicleServiceManagementSystem.Repository;

import com.example.OnlineVehicleServiceManagementSystem.Model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);
}