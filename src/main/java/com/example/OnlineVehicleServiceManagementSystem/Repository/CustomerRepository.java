package com.example.OnlineVehicleServiceManagementSystem.Repository;

import com.example.OnlineVehicleServiceManagementSystem.Model.Customer;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
}