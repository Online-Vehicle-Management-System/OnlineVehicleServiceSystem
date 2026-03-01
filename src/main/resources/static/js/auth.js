// ── AUTH MODULE ──
const Auth = {
    getCurrentUser() {
        const u = sessionStorage.getItem('user');
        return u ? JSON.parse(u) : null;
    },
    login(email, password) {
        const users = JSON.parse(localStorage.getItem('users') || '[]');
        const user = users.find(u => u.email === email && u.password === password);
        if (user) {
            sessionStorage.setItem('user', JSON.stringify(user));
            return { success: true, user };
        }
        // default admin
        if (email === 'admin@autocare.lk' && password === 'Admin@123') {
            const admin = { id: 'admin', name: 'System Admin', email, role: 'Admin', avatar: 'A' };
            sessionStorage.setItem('user', JSON.stringify(admin));
            return { success: true, user: admin };
        }
        return { success: false, message: 'Invalid credentials' };
    },
    logout() {
        sessionStorage.removeItem('user');
        window.location.href = 'login.html';
    },
    requireAuth() {
        if (!this.getCurrentUser()) {
            window.location.href = 'login.html';
        }
    }
};

// ── TOAST NOTIFICATIONS ──
function showToast(msg, type = 'success') {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || '📢'}</span><span>${msg}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(40px)'; toast.style.transition = '0.3s'; setTimeout(() => toast.remove(), 300); }, 3500);
}

// ── LOCAL STORAGE HELPERS ──
const DB = {
    get(key) { return JSON.parse(localStorage.getItem(key) || '[]'); },
    set(key, val) { localStorage.setItem(key, JSON.stringify(val)); },
    addItem(key, item) {
        const arr = this.get(key);
        item.id = item.id || Date.now().toString();
        item.createdAt = item.createdAt || new Date().toISOString();
        arr.push(item);
        this.set(key, arr);
        return item;
    },
    updateItem(key, id, updates) {
        const arr = this.get(key);
        const idx = arr.findIndex(i => i.id == id);
        if (idx > -1) { arr[idx] = { ...arr[idx], ...updates, updatedAt: new Date().toISOString() }; this.set(key, arr); return arr[idx]; }
        return null;
    },
    deleteItem(key, id) {
        const arr = this.get(key).filter(i => i.id != id);
        this.set(key, arr);
    },
    findById(key, id) { return this.get(key).find(i => i.id == id) || null; }
};

// ── CSV EXPORT ──
function exportToCSV(data, filename) {
    if (!data.length) { showToast('No data to export', 'error'); return; }
    const headers = Object.keys(data[0]);
    const rows = data.map(row => headers.map(h => `"${(row[h] ?? '').toString().replace(/"/g,'""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${filename}_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    showToast(`Exported ${data.length} records to CSV`, 'success');
}

// ── VALIDATION HELPERS ──
const Validate = {
    required(val) { return val !== null && val !== undefined && val.toString().trim() !== ''; },
    email(val) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val); },
    phone(val) { return /^[0-9]{10}$/.test(val.replace(/\s/g,'')); },
    minLen(val, n) { return val.length >= n; },
    number(val) { return !isNaN(val) && val !== ''; },
    positive(val) { return Number(val) > 0; },
    nic(val) { return /^[0-9]{9}[vVxX]$|^[0-9]{12}$/.test(val); },
    plate(val) { return /^[A-Z]{2,3}-\d{4}$|^[A-Z]{1,3}\s?\d{4}$/.test(val.toUpperCase()); },

    field(inputEl, rule, msg) {
        const errEl = inputEl.parentElement.querySelector('.error-msg');
        if (!rule(inputEl.value)) {
            inputEl.classList.add('error');
            if (errEl) { errEl.textContent = msg; errEl.classList.add('show'); }
            return false;
        } else {
            inputEl.classList.remove('error');
            if (errEl) errEl.classList.remove('show');
            return true;
        }
    },
    clearAll(form) {
        form.querySelectorAll('input,select,textarea').forEach(el => el.classList.remove('error'));
        form.querySelectorAll('.error-msg').forEach(el => el.classList.remove('show'));
    }
};

// ── SEED DEMO DATA ──
function seedDemoData() {
    if (localStorage.getItem('seeded')) return;

    // Customers
    DB.set('customers', [
        { id: '1', name: 'Kasun Perera', email: 'kasun@mail.com', phone: '0712345678', nic: '982341567V', address: 'Colombo 07', role: 'Vehicle Owner', status: 'Active', createdAt: '2025-01-10T08:00:00Z' },
        { id: '2', name: 'Amali Silva', email: 'amali@mail.com', phone: '0778901234', nic: '895671234V', address: 'Kandy', role: 'Vehicle Owner', status: 'Active', createdAt: '2025-02-15T10:00:00Z' },
        { id: '3', name: 'Nimal Garage', email: 'nimal@garage.lk', phone: '0751234567', nic: '198756789V', address: 'Gampaha', role: 'Garage Owner', status: 'Active', createdAt: '2025-03-05T09:00:00Z' },
    ]);

    // Vehicles
    DB.set('vehicles', [
        { id: '1', plate: 'WP-1234', make: 'Toyota', model: 'Vitz', year: '2018', type: 'Car', customerId: '1', customerName: 'Kasun Perera', color: 'White', engine: '1.0L', status: 'Active', insurance: '2026-06-30', createdAt: '2025-01-12T08:00:00Z' },
        { id: '2', plate: 'CP-5678', make: 'Honda', model: 'Civic', year: '2020', type: 'Car', customerId: '2', customerName: 'Amali Silva', color: 'Silver', engine: '1.5L Turbo', status: 'In Service', insurance: '2026-03-15', createdAt: '2025-02-20T10:00:00Z' },
        { id: '3', plate: 'NW-9012', make: 'Bajaj', model: 'Pulsar', year: '2019', type: 'Motorcycle', customerId: '1', customerName: 'Kasun Perera', color: 'Black', engine: '150cc', status: 'Active', insurance: '2025-12-01', createdAt: '2025-03-10T09:00:00Z' },
    ]);

    // Services
    DB.set('services', [
        { id: '1', name: 'Full Service', category: 'Routine Maintenance', price: '4500', duration: '3 hours', description: 'Complete vehicle inspection and oil change', status: 'Active', createdAt: '2025-01-01T08:00:00Z' },
        { id: '2', name: 'Brake Repair', category: 'Repairs', price: '6500', duration: '2 hours', description: 'Brake pad replacement and disc inspection', status: 'Active', createdAt: '2025-01-01T08:00:00Z' },
        { id: '3', name: 'AC Repair', category: 'Repairs', price: '8000', duration: '4 hours', description: 'Air conditioning system inspection and gas refill', status: 'Active', createdAt: '2025-01-01T08:00:00Z' },
        { id: '4', name: 'Tire Change', category: 'Routine Maintenance', price: '2500', duration: '1 hour', description: 'Tire rotation and replacement', status: 'Active', createdAt: '2025-01-01T08:00:00Z' },
    ]);

    // Bookings
    DB.set('bookings', [
        { id: '1', bookingNo: 'BK-001', customerId: '1', customerName: 'Kasun Perera', vehicleId: '1', vehicle: 'WP-1234 Toyota Vitz', serviceId: '1', service: 'Full Service', date: '2026-03-05', time: '09:00', status: 'Confirmed', notes: '', createdAt: '2026-02-20T08:00:00Z' },
        { id: '2', bookingNo: 'BK-002', customerId: '2', customerName: 'Amali Silva', vehicleId: '2', vehicle: 'CP-5678 Honda Civic', serviceId: '3', service: 'AC Repair', date: '2026-03-08', time: '10:30', status: 'Pending', notes: 'AC not cooling', createdAt: '2026-02-22T09:00:00Z' },
        { id: '3', bookingNo: 'BK-003', customerId: '1', customerName: 'Kasun Perera', vehicleId: '3', vehicle: 'NW-9012 Bajaj Pulsar', serviceId: '4', service: 'Tire Change', date: '2026-02-25', time: '14:00', status: 'Completed', notes: '', createdAt: '2026-02-18T10:00:00Z' },
    ]);

    // Invoices
    DB.set('invoices', [
        { id: '1', invoiceNo: 'INV-001', bookingId: '3', customerId: '1', customerName: 'Kasun Perera', vehicle: 'NW-9012 Bajaj Pulsar', service: 'Tire Change', amount: '2500', tax: '375', total: '2875', status: 'Paid', paymentMethod: 'Cash', date: '2026-02-25', createdAt: '2026-02-25T16:00:00Z' },
    ]);

    // Feedback
    DB.set('feedbacks', [
        { id: '1', customerId: '1', customerName: 'Kasun Perera', garageId: '3', garageName: 'Nimal Garage', rating: 5, comment: 'Excellent service! Very professional and timely.', status: 'Published', createdAt: '2026-02-26T09:00:00Z' },
        { id: '2', customerId: '2', customerName: 'Amali Silva', garageId: '3', garageName: 'Nimal Garage', rating: 4, comment: 'Good service but took a bit longer than expected.', status: 'Published', createdAt: '2026-02-25T14:00:00Z' },
    ]);

    localStorage.setItem('seeded', 'true');
}

seedDemoData();