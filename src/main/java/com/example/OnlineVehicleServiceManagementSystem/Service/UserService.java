package com.example.OnlineVehicleServiceManagementSystem.Service;

import com.example.OnlineVehicleServiceManagementSystem.Model.User;
import com.example.OnlineVehicleServiceManagementSystem.Repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    public String register(User user) {

        // Check duplicate email
        if (userRepository.findByEmail(user.getEmail()).isPresent()) {
            return "Email already exists!";
        }

        userRepository.save(user);
        return "Success";
    }

    // ================= LOGIN =================
    public User login(String email, String password) {

        Optional<User> optionalUser = userRepository.findByEmail(email);

        if (optionalUser.isPresent()) {

            User user = optionalUser.get();

            if (user.getPassword().equals(password)) {
                return user;
            }
        }

        return null;
    }

    // ================= GET ALL USERS =================
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    // ================= GET USER BY ID =================
    public User getUserById(Long id) {
        return userRepository.findById(id).orElse(null);
    }

    // ================= UPDATE USER =================
    public String updateUser(User updatedUser) {

        Optional<User> optionalUser = userRepository.findById(updatedUser.getId());

        if (optionalUser.isPresent()) {

            User existingUser = optionalUser.get();

            existingUser.setName(updatedUser.getName());
            existingUser.setEmail(updatedUser.getEmail());
            existingUser.setPhone(updatedUser.getPhone());
            existingUser.setRole(updatedUser.getRole());

            userRepository.save(existingUser);

            return "Updated Successfully";
        }

        return "User not found";
    }

    // ================= DELETE USER =================
    public String deleteUser(Long id) {

        if (userRepository.existsById(id)) {
            userRepository.deleteById(id);
            return "Deleted Successfully";
        }

        return "User not found";
    }


    public String changePassword(Long userId, String oldPassword, String newPassword) {

        Optional<User> optionalUser = userRepository.findById(userId);

        if (optionalUser.isPresent()) {

            User user = optionalUser.get();

            if (user.getPassword().equals(oldPassword)) {

                user.setPassword(newPassword);
                userRepository.save(user);

                return "Password Changed Successfully";
            } else {
                return "Old password incorrect";
            }
        }

        return "User not found";
    }
}