package com.example.OnlineVehicleServiceManagementSystem.Controller;

import com.example.OnlineVehicleServiceManagementSystem.Model.Customer;
import com.example.OnlineVehicleServiceManagementSystem.Service.CustomerService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

@Controller
@RequestMapping("/customers")
public class CustomerController {

    @Autowired
    private CustomerService customerService;

    // Show customer panel
    @GetMapping("/add")
    public String showForm(Model model) {
        model.addAttribute("customer", new Customer());
        return "customer-panel";
    }

    // Save customer
    @PostMapping("/save")
    public String saveCustomer(@ModelAttribute Customer customer) {

        customer.setStatus("ACTIVE");
        customerService.save(customer);

        return "redirect:/customers/list";
    }

    // List customers
    @GetMapping("/list")
    public String listCustomers(Model model) {

        model.addAttribute("customers", customerService.getAll());
        return "customer-list";
    }
}