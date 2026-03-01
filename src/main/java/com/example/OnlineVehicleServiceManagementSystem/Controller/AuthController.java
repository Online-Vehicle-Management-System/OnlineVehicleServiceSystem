package com.example.OnlineVehicleServiceManagementSystem.Controller;

import com.example.OnlineVehicleServiceManagementSystem.Model.User;
import com.example.OnlineVehicleServiceManagementSystem.Service.UserService;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

@Controller
public class AuthController {

    @Autowired
    private UserService userService;

    // HOME
    @GetMapping("/")
    public String home() {
        return "landing.html";
    }

    // LOGIN PAGE
    @GetMapping("/login")
    public String loginPage() {
        return "login.html";
    }

    // LOGIN PROCESS
    @PostMapping("/login")
    public String login(@RequestParam String email,
                        @RequestParam String password,
                        HttpSession session,
                        Model model) {

        User user = userService.login(email, password);

        if (user != null) {
            session.setAttribute("loggedUser", user);
            return "redirect:/dashboard";
        }

        model.addAttribute("error", "Invalid email or password");
        return "login.html";
    }

    // REGISTER PAGE
    @GetMapping("/register")
    public String registerPage() {
        return "register.html";
    }

    // REGISTER PROCESS
    @PostMapping("/register")
    public String register(@RequestParam String name,
                           @RequestParam String email,
                           @RequestParam String password) {

        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(password);

        userService.register(user);

        return "redirect:/login";
    }

    // DASHBOARD
    @GetMapping("/dashboard")
    public String dashboard(HttpSession session, Model model) {

        User user = (User) session.getAttribute("loggedUser");

        if (user == null) {
            return "redirect:/login";
        }

        model.addAttribute("user", user);
        return "dashboard.html";
    }

    // LOGOUT
    @GetMapping("/logout")
    public String logout(HttpSession session) {
        session.invalidate();
        return "redirect:/login";
    }
}