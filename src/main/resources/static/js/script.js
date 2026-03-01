'use strict';

// ============================================================
// 1. CONSTANTS & CONFIG
// ============================================================
const APP_NAME    = 'AutoCare Pro';
const TAX_RATE    = 0.15;          // 15% tax on invoices
const PAGE_SIZE   = 8;             // rows per table page
const DATE_LOCALE = 'en-LK';

const BOOKING_STATUSES  = ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'];
const INVOICE_STATUSES  = ['Pending', 'Paid', 'Overdue'];
const VEHICLE_STATUSES  = ['Active', 'In Service', 'Ready for Pickup', 'Inactive'];
const CUSTOMER_ROLES    = ['Vehicle Owner', 'Garage Owner', 'Admin'];
const SERVICE_CATEGORIES = ['Routine Maintenance', 'Repairs', 'Emergency Services', 'Diagnostics'];
const PAYMENT_METHODS   = ['Cash', 'Credit Card', 'Debit Card', 'Bank Transfer'];
const VEHICLE_TYPES     = ['Car', 'Motorcycle', 'Van', 'Truck', 'SUV', 'Three-Wheeler'];

// Badge colour maps (reused across pages)
const BADGE_STATUS = {
    // Booking
    'Pending'          : 'badge-warning',
    'Confirmed'        : 'badge-info',
    'In Progress'      : 'badge-orange',
    'Completed'        : 'badge-success',
    'Cancelled'        : 'badge-danger',
    // Invoice
    'Paid'             : 'badge-success',
    'Overdue'          : 'badge-danger',
    // General
    'Active'           : 'badge-success',
    'Inactive'         : 'badge-neutral',
    'In Service'       : 'badge-warning',
    'Ready for Pickup' : 'badge-info',
    'Published'        : 'badge-success',
    'Hidden'           : 'badge-neutral',
};

const BADGE_ROLE = {
    'Vehicle Owner' : 'badge-info',
    'Garage Owner'  : 'badge-orange',
    'Admin'         : 'badge-purple',
};

const CAT_BADGE = {
    'Routine Maintenance' : 'badge-success',
    'Repairs'             : 'badge-warning',
    'Emergency Services'  : 'badge-danger',
    'Diagnostics'         : 'badge-info',
};

const CAT_ICON = {
    'Routine Maintenance' : '🔄',
    'Repairs'             : '🔩',
    'Emergency Services'  : '🚨',
    'Diagnostics'         : '🔬',
};


// ============================================================
// 2. LOCAL STORAGE DATABASE (DB)
// ============================================================
const DB = {
    /**
     * Get all records for a collection key.
     * @param {string} key
     * @returns {Array}
     */
    get(key) {
        try {
            return JSON.parse(localStorage.getItem(key) || '[]');
        } catch {
            return [];
        }
    },

    /**
     * Replace the entire collection.
     * @param {string} key
     * @param {Array}  data
     */
    set(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    },

    /**
     * Add a new item; auto-assigns id and createdAt.
     * @param {string} key
     * @param {Object} item
     * @returns {Object} the stored item (with id)
     */
    addItem(key, item) {
        const arr  = this.get(key);
        item.id        = item.id        || String(Date.now());
        item.createdAt = item.createdAt || new Date().toISOString();
        arr.push(item);
        this.set(key, arr);
        return item;
    },

    /**
     * Update an existing item by id.
     * @param {string} key
     * @param {string|number} id
     * @param {Object} updates
     * @returns {Object|null}
     */
    updateItem(key, id, updates) {
        const arr = this.get(key);
        const idx = arr.findIndex(i => String(i.id) === String(id));
        if (idx === -1) return null;
        arr[idx] = { ...arr[idx], ...updates, updatedAt: new Date().toISOString() };
        this.set(key, arr);
        return arr[idx];
    },

    /**
     * Delete an item by id.
     * @param {string} key
     * @param {string|number} id
     */
    deleteItem(key, id) {
        this.set(key, this.get(key).filter(i => String(i.id) !== String(id)));
    },

    /**
     * Find a single item by id.
     * @param {string} key
     * @param {string|number} id
     * @returns {Object|null}
     */
    findById(key, id) {
        return this.get(key).find(i => String(i.id) === String(id)) || null;
    },

    /**
     * Find items matching a predicate.
     * @param {string}   key
     * @param {Function} predicate
     * @returns {Array}
     */
    where(key, predicate) {
        return this.get(key).filter(predicate);
    },

    /**
     * Count records (optionally filtered).
     * @param {string}   key
     * @param {Function} [predicate]
     * @returns {number}
     */
    count(key, predicate) {
        const arr = this.get(key);
        return predicate ? arr.filter(predicate).length : arr.length;
    },
};


// ============================================================
// 3. AUTH MODULE
// ============================================================
const Auth = {
    /**
     * Get the currently logged-in user from sessionStorage.
     * @returns {Object|null}
     */
    getCurrentUser() {
        try {
            const raw = sessionStorage.getItem('currentUser');
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    },

    /**
     * Attempt login. Returns { success, user } or { success, message }.
     * @param {string} email
     * @param {string} password
     * @returns {{ success: boolean, user?: Object, message?: string }}
     */
    login(email, password) {
        // Check registered users in DB
        const users = DB.get('customers');
        const match = users.find(u => u.email === email && u.password === password);
        if (match) {
            const user = {
                id     : match.id,
                name   : match.name,
                email  : match.email,
                role   : match.role,
                avatar : match.name ? match.name[0].toUpperCase() : 'U',
            };
            sessionStorage.setItem('currentUser', JSON.stringify(user));
            return { success: true, user };
        }

        // Default admin credentials
        if (email === 'admin@autocare.lk' && password === 'Admin@123') {
            const admin = {
                id     : 'admin-001',
                name   : 'System Admin',
                email,
                role   : 'Admin',
                avatar : 'A',
            };
            sessionStorage.setItem('currentUser', JSON.stringify(admin));
            return { success: true, user: admin };
        }

        return { success: false, message: 'Invalid email or password.' };
    },

    /**
     * Log out the current user and redirect to login.
     */
    logout() {
        sessionStorage.removeItem('currentUser');
        window.location.href = 'login.html';
    },

    /**
     * Redirect to login if no session exists.
     */
    requireAuth() {
        if (!this.getCurrentUser()) {
            window.location.href = 'login.html';
        }
    },

    /**
     * Set the user avatar element text using current user's initial.
     * @param {string} [elementId='userAvatar']
     */
    setAvatarUI(elementId = 'userAvatar') {
        const user = this.getCurrentUser();
        const el   = document.getElementById(elementId);
        if (el && user) el.textContent = user.avatar || user.name[0];
    },
};


// ============================================================
// 4. VALIDATION MODULE
// ============================================================
const Validate = {
    required(val) {
        return val !== null && val !== undefined && String(val).trim() !== '';
    },
    email(val) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).trim());
    },
    phone(val) {
        return /^[0-9]{10}$/.test(String(val).replace(/[\s\-]/g, ''));
    },
    minLen(val, n) {
        return String(val).length >= n;
    },
    maxLen(val, n) {
        return String(val).length <= n;
    },
    number(val) {
        return val !== '' && !isNaN(Number(val));
    },
    positiveNumber(val) {
        return this.number(val) && Number(val) > 0;
    },
    nonNegative(val) {
        return this.number(val) && Number(val) >= 0;
    },
    nic(val) {
        return /^[0-9]{9}[vVxX]$/.test(val) || /^[0-9]{12}$/.test(val);
    },
    licensePlate(val) {
        return /^[A-Za-z]{1,3}[\s\-]?[0-9]{4}$/.test(String(val).trim());
    },
    futureDate(val) {
        return val && new Date(val) >= new Date(new Date().toDateString());
    },
    dateRange(start, end) {
        return start && end && new Date(start) <= new Date(end);
    },
    url(val) {
        try { new URL(val); return true; } catch { return false; }
    },

    /**
     * Validate a single input element.
     * Shows/hides the sibling .error-msg element automatically.
     * @param {HTMLElement} inputEl
     * @param {Function}    rule        - receives the input's value, returns boolean
     * @param {string}      [msg]       - override message (falls back to .error-msg current text)
     * @returns {boolean}
     */
    field(inputEl, rule, msg) {
        if (!inputEl) return true;
        const errEl  = inputEl.parentElement
            ? inputEl.parentElement.querySelector('.error-msg')
            : null;
        const passed = rule(inputEl.value);
        if (!passed) {
            inputEl.classList.add('error');
            if (errEl) {
                if (msg) errEl.textContent = msg;
                errEl.classList.add('show');
            }
        } else {
            inputEl.classList.remove('error');
            if (errEl) errEl.classList.remove('show');
        }
        return passed;
    },

    /**
     * Clear all error states within a form element.
     * @param {HTMLElement} formEl
     */
    clearAll(formEl) {
        if (!formEl) return;
        formEl.querySelectorAll('input, select, textarea').forEach(el => el.classList.remove('error'));
        formEl.querySelectorAll('.error-msg').forEach(el => el.classList.remove('show'));
    },
};


// ============================================================
// 5. TOAST NOTIFICATION
// ============================================================
/**
 * Show a toast notification.
 * @param {string} message
 * @param {'success'|'error'|'info'|'warning'} [type='success']
 * @param {number} [duration=3500]  milliseconds before auto-dismiss
 */
function showToast(message, type = 'success', duration = 3500) {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
    <span class="toast-icon">${icons[type] || '📢'}</span>
    <span class="toast-msg">${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
  `;
    container.appendChild(toast);

    // Auto-dismiss
    setTimeout(() => {
        toast.style.opacity    = '0';
        toast.style.transform  = 'translateX(40px)';
        toast.style.transition = '0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}


// ============================================================
// 6. CSV EXPORT
// ============================================================
/**
 * Export an array of objects to a CSV file download.
 * @param {Object[]} data
 * @param {string}   filename   (without .csv extension)
 */
function exportToCSV(data, filename) {
    if (!data || !data.length) {
        showToast('No data to export.', 'error');
        return;
    }

    const headers = Object.keys(data[0]);
    const escape  = val => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows    = data.map(row => headers.map(h => escape(row[h])).join(','));
    const csv     = [headers.join(','), ...rows].join('\r\n');

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href     = url;
    link.download = `${filename}_${formatDate(new Date())}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`Exported ${data.length} record(s) to CSV ✅`, 'success');
}


// ============================================================
// 7. DATE & NUMBER HELPERS
// ============================================================
/**
 * Format a Date object as YYYY-MM-DD.
 * @param {Date} date
 * @returns {string}
 */
function formatDate(date) {
    if (!(date instanceof Date) || isNaN(date)) return '—';
    return date.toISOString().slice(0, 10);
}

/**
 * Format a date string for display.
 * @param {string} iso
 * @returns {string}
 */
function displayDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString(DATE_LOCALE, { year: 'numeric', month: 'short', day: '2-digit' });
}

/**
 * Format a date-time string for display.
 * @param {string} iso
 * @returns {string}
 */
function displayDateTime(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleString(DATE_LOCALE, {
        year: 'numeric', month: 'short', day: '2-digit',
        hour: '2-digit', minute: '2-digit',
    });
}

/**
 * Return 'X days ago', 'Today', etc.
 * @param {string} iso
 * @returns {string}
 */
function timeAgo(iso) {
    if (!iso) return '—';
    const diff = Date.now() - new Date(iso).getTime();
    const d    = Math.floor(diff / 86400000);
    if (d === 0)  return 'Today';
    if (d === 1)  return 'Yesterday';
    if (d < 7)   return `${d} days ago`;
    if (d < 30)  return `${Math.floor(d / 7)} week(s) ago`;
    if (d < 365) return `${Math.floor(d / 30)} month(s) ago`;
    return `${Math.floor(d / 365)} year(s) ago`;
}

/**
 * Format a number as Sri Lankan Rupee string.
 * @param {number|string} val
 * @returns {string}
 */
function formatCurrency(val) {
    const n = Number(val);
    if (isNaN(n)) return 'Rs. 0';
    return 'Rs. ' + n.toLocaleString('en-LK');
}

/**
 * Calculate invoice totals.
 * @param {number} amount  base amount
 * @param {number} [rate]  tax rate (defaults to TAX_RATE)
 * @returns {{ amount: number, tax: number, total: number }}
 */
function calcInvoiceTotals(amount, rate = TAX_RATE) {
    const a   = Math.max(0, Number(amount) || 0);
    const tax = Math.round(a * rate);
    return { amount: a, tax, total: a + tax };
}

/**
 * Today's date string YYYY-MM-DD (for min= attributes).
 * @returns {string}
 */
function todayStr() {
    return formatDate(new Date());
}


// ============================================================
// 8. AUTO-INCREMENT ID GENERATORS
// ============================================================
function generateBookingNo() {
    const n = DB.count('bookings') + 1;
    return 'BK-' + String(n).padStart(4, '0');
}

function generateInvoiceNo() {
    const n = DB.count('invoices') + 1;
    return 'INV-' + String(n).padStart(4, '0');
}

function generateCustomerId() {
    return 'CUST-' + String(DB.count('customers') + 1).padStart(4, '0');
}


// ============================================================
// 9. BADGE & UI HELPERS
// ============================================================
/**
 * Create an HTML badge span.
 * @param {string} text
 * @param {string} cls  - CSS class like 'badge-success'
 * @returns {string} HTML string
 */
function badge(text, cls = 'badge-neutral') {
    return `<span class="badge ${cls}">${text}</span>`;
}

/**
 * Return badge HTML for a booking/invoice/vehicle status.
 * @param {string} status
 * @returns {string} HTML
 */
function statusBadge(status) {
    return badge(status, BADGE_STATUS[status] || 'badge-neutral');
}

/**
 * Return badge HTML for a customer role.
 * @param {string} role
 * @returns {string} HTML
 */
function roleBadge(role) {
    return badge(role, BADGE_ROLE[role] || 'badge-neutral');
}

/**
 * Render a star rating string (filled + empty stars).
 * @param {number} rating  1-5
 * @param {number} [max=5]
 * @returns {string}
 */
function renderStars(rating, max = 5) {
    let html = '';
    for (let i = 1; i <= max; i++) {
        html += `<span style="color:${i <= rating ? '#f59e0b' : '#e2e8f0'};font-size:15px">★</span>`;
    }
    return html;
}

/**
 * Avatar circle HTML using first initial.
 * @param {string} name
 * @param {number} [size=36]
 * @returns {string}
 */
function avatarHtml(name = '?', size = 36) {
    const initial = name.trim()[0]?.toUpperCase() || '?';
    return `<div style="width:${size}px;height:${size}px;border-radius:50%;background:var(--primary);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:${Math.round(size * 0.4)}px;flex-shrink:0">${initial}</div>`;
}

/**
 * Empty state HTML block.
 * @param {string} icon    emoji
 * @param {string} title
 * @param {string} [sub]
 * @returns {string}
 */
function emptyState(icon, title, sub = '') {
    return `<div class="empty-state">
    <div class="empty-icon">${icon}</div>
    <h3>${title}</h3>
    ${sub ? `<p>${sub}</p>` : ''}
  </div>`;
}


// ============================================================
// 10. PAGINATION HELPER
// ============================================================
/**
 * Build pagination HTML and attach click handlers.
 * @param {HTMLElement} container   element to inject into
 * @param {number}      total       total record count
 * @param {number}      currentPage
 * @param {number}      pageSize
 * @param {Function}    onPageChange  callback(newPage)
 */
function renderPagination(container, total, currentPage, pageSize, onPageChange) {
    if (!container) return;
    const pages   = Math.max(1, Math.ceil(total / pageSize));
    const start   = Math.min((currentPage - 1) * pageSize + 1, total);
    const end     = Math.min(currentPage * pageSize, total);

    let html = `<span class="page-info">Showing ${start}–${end} of ${total}</span>
    <div style="display:flex;gap:6px;margin-left:auto">`;

    // Previous
    html += `<button class="page-btn" ${currentPage === 1 ? 'disabled style="opacity:.4"' : ''} data-page="${currentPage - 1}">‹</button>`;

    // Page numbers (max 7 visible)
    const window_size = 3;
    let lo = Math.max(1, currentPage - window_size);
    let hi = Math.min(pages, currentPage + window_size);
    if (lo > 1)     html += `<button class="page-btn" data-page="1">1</button>${lo > 2 ? '<span style="padding:0 4px;color:var(--text-muted)">…</span>' : ''}`;
    for (let p = lo; p <= hi; p++) {
        html += `<button class="page-btn${p === currentPage ? ' active' : ''}" data-page="${p}">${p}</button>`;
    }
    if (hi < pages) html += `${hi < pages - 1 ? '<span style="padding:0 4px;color:var(--text-muted)">…</span>' : ''}<button class="page-btn" data-page="${pages}">${pages}</button>`;

    // Next
    html += `<button class="page-btn" ${currentPage === pages ? 'disabled style="opacity:.4"' : ''} data-page="${currentPage + 1}">›</button>`;
    html += `</div>`;

    container.innerHTML = html;

    container.querySelectorAll('.page-btn[data-page]').forEach(btn => {
        btn.addEventListener('click', () => {
            const p = Number(btn.dataset.page);
            if (p >= 1 && p <= pages && p !== currentPage) onPageChange(p);
        });
    });
}


// ============================================================
// 11. MODAL HELPERS
// ============================================================
/**
 * Open a modal overlay by id.
 * @param {string} modalId
 */
function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('open');
}

/**
 * Close a modal overlay by id.
 * @param {string} modalId
 */
function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('open');
}

// Close modal when clicking overlay background
document.addEventListener('click', e => {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.classList.remove('open');
    }
});

// Close modal on Escape key
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.open').forEach(el => el.classList.remove('open'));
    }
});


// ============================================================
// 12. SELECT POPULATION HELPERS
// ============================================================
/**
 * Populate a <select> with options from a DB collection.
 * @param {string}  selectId
 * @param {string}  dbKey          collection name
 * @param {string}  valueField     field used as option value
 * @param {string}  labelField     field used as option label
 * @param {string}  [selectedVal]  pre-selected value
 * @param {string}  [placeholder]  first empty option text
 * @param {Function}[filter]       optional filter predicate
 */
function populateSelect(selectId, dbKey, valueField, labelField, selectedVal = '', placeholder = 'Select…', filter = null) {
    const el = document.getElementById(selectId);
    if (!el) return;
    let data = DB.get(dbKey);
    if (filter) data = data.filter(filter);
    el.innerHTML = `<option value="">${placeholder}</option>`
        + data.map(item => `<option value="${item[valueField]}" ${String(item[valueField]) === String(selectedVal) ? 'selected' : ''}>${item[labelField]}</option>`).join('');
}

/**
 * Load vehicles for a specific customer into a select.
 * @param {string} customerSelectId
 * @param {string} vehicleSelectId
 * @param {string} [selectedVehicleId]
 */
function loadVehiclesForCustomer(customerSelectId, vehicleSelectId, selectedVehicleId = '') {
    const custId = document.getElementById(customerSelectId)?.value;
    const sel    = document.getElementById(vehicleSelectId);
    if (!sel) return;
    if (!custId) { sel.innerHTML = '<option value="">Select vehicle…</option>'; return; }
    const vehicles = DB.where('vehicles', v => v.customerId === custId && v.status !== 'Inactive');
    sel.innerHTML = `<option value="">Select vehicle…</option>`
        + vehicles.map(v => `<option value="${v.id}" ${v.id === selectedVehicleId ? 'selected' : ''}>${v.plate} – ${v.make} ${v.model}</option>`).join('');
}


// ============================================================
// 13. BOOKING CONFLICT CHECKER
// ============================================================
/**
 * Check whether a vehicle already has a booking at the given date/time.
 * @param {string} vehicleId
 * @param {string} date         YYYY-MM-DD
 * @param {string} time         HH:MM
 * @param {string} [excludeId]  booking id to ignore (for edits)
 * @returns {boolean}
 */
function hasBookingConflict(vehicleId, date, time, excludeId = null) {
    return DB.where('bookings', b =>
        String(b.id)        !== String(excludeId) &&
        b.vehicleId         === vehicleId &&
        b.date              === date &&
        b.time              === time &&
        b.status            !== 'Cancelled'
    ).length > 0;
}


// ============================================================
// 14. INSURANCE EXPIRY HELPER
// ============================================================
/**
 * Return an object describing insurance status for a vehicle.
 * @param {string|null} expiryDateStr  YYYY-MM-DD
 * @returns {{ label: string, badgeCls: string, daysLeft: number|null }}
 */
function insuranceStatus(expiryDateStr) {
    if (!expiryDateStr) return { label: '—', badgeCls: 'badge-neutral', daysLeft: null };
    const expiry   = new Date(expiryDateStr);
    const today    = new Date();
    const daysLeft = Math.floor((expiry - today) / 86400000);

    if (daysLeft < 0)  return { label: '⛔ Expired',              badgeCls: 'badge-danger',  daysLeft };
    if (daysLeft <= 30) return { label: `⚠️ Expiring in ${daysLeft}d`, badgeCls: 'badge-warning', daysLeft };
    return { label: displayDate(expiryDateStr), badgeCls: 'badge-success', daysLeft };
}


// ============================================================
// 15. DASHBOARD / STATS HELPER
// ============================================================
/**
 * Build a stats-card HTML block.
 * @param {string} icon
 * @param {string} label
 * @param {string|number} value
 * @param {string} [note]
 * @param {string} [cls]   colour class: blue | orange | green | purple | red
 * @returns {string}
 */
function statCard(icon, label, value, note = '', cls = 'blue') {
    return `
    <div class="stat-card">
      <div class="stat-icon ${cls}">${icon}</div>
      <div class="stat-info">
        <p>${label}</p>
        <h3>${value}</h3>
        ${note ? `<small>${note}</small>` : ''}
      </div>
    </div>`;
}

/**
 * Inject stat cards into a container element.
 * @param {string}  containerId
 * @param {Array}   cards   array of { icon, label, value, note, cls }
 */
function renderStatCards(containerId, cards) {
    const el = document.getElementById(containerId);
    if (el) el.innerHTML = cards.map(c => statCard(c.icon, c.label, c.value, c.note, c.cls)).join('');
}


// ============================================================
// 16. PRINT / INVOICE GENERATOR
// ============================================================
/**
 * Open a new browser tab and print an invoice.
 * @param {Object} inv  invoice record from DB
 */
function printInvoice(inv) {
    if (!inv) { showToast('Invoice not found.', 'error'); return; }
    const w = window.open('', '_blank');
    w.document.write(`<!DOCTYPE html>
<html lang="en"><head>
  <meta charset="UTF-8">
  <title>Invoice ${inv.invoiceNo}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: #1e293b; max-width: 720px; margin: 40px auto; padding: 0 20px; }
    .header { background: #0f4c81; color: #fff; padding: 28px 32px; border-radius: 14px 14px 0 0; display: flex; justify-content: space-between; align-items: flex-start; }
    .header h1 { font-size: 22px; }
    .header .inv-no { font-size: 20px; font-weight: 800; font-family: monospace; }
    .body { border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 14px 14px; padding: 28px 32px; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .meta-item p { font-size: 11px; text-transform: uppercase; color: #64748b; margin-bottom: 4px; }
    .meta-item h3 { font-size: 15px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th, td { padding: 11px 14px; text-align: left; border-bottom: 1px solid #e2e8f0; }
    th { background: #f8fafc; font-size: 12px; text-transform: uppercase; color: #64748b; }
    .total-row td { background: #eff6ff; font-weight: 800; font-size: 16px; color: #0f4c81; }
    .status { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 700;
              background: ${inv.status === 'Paid' ? '#dcfce7' : inv.status === 'Overdue' ? '#fee2e2' : '#fef9c3'};
              color:      ${inv.status === 'Paid' ? '#15803d' : inv.status === 'Overdue' ? '#b91c1c' : '#a16207'}; }
    .footer { text-align: center; color: #94a3b8; font-size: 12px; margin-top: 24px; }
    @media print { body { margin: 0; } }
  </style>
</head><body>
  <div class="header">
    <div>
      <h1>🚘 ${APP_NAME}</h1>
      <p style="opacity:.7;margin-top:4px;font-size:13px">Vehicle Service Management System</p>
    </div>
    <div style="text-align:right">
      <div class="inv-no">${inv.invoiceNo}</div>
      <div style="opacity:.7;font-size:13px;margin-top:4px">Date: ${inv.date || '—'}</div>
      <span class="status">${inv.status}</span>
    </div>
  </div>
  <div class="body">
    <div class="meta">
      <div class="meta-item"><p>Bill To</p><h3>${inv.customerName}</h3><span style="font-size:13px;color:#64748b">${inv.vehicle || ''}</span></div>
      <div class="meta-item" style="text-align:right"><p>Payment Method</p><h3>${inv.paymentMethod || 'Cash'}</h3></div>
    </div>
    <table>
      <thead><tr><th>Description</th><th>Parts Used</th><th style="text-align:right">Amount</th></tr></thead>
      <tbody>
        <tr><td>${inv.service || '—'}</td><td style="color:#64748b;font-size:13px">${inv.parts || '—'}</td><td style="text-align:right">${formatCurrency(inv.amount)}</td></tr>
        <tr><td colspan="2" style="color:#64748b">Tax (${Math.round(TAX_RATE * 100)}%)</td><td style="text-align:right;color:#64748b">${formatCurrency(inv.tax)}</td></tr>
        <tr class="total-row"><td colspan="2">TOTAL AMOUNT</td><td style="text-align:right">${formatCurrency(inv.total)}</td></tr>
      </tbody>
    </table>
    <div class="footer">
      <p>Thank you for choosing ${APP_NAME}!</p>
      <p>ITP_IT_137 · SLIIT IT2150 – 2026</p>
    </div>
  </div>
</body></html>`);
    w.document.close();
    setTimeout(() => w.print(), 400);
}


// ============================================================
// 17. SEED / DEMO DATA
// ============================================================
function seedDemoData() {
    if (localStorage.getItem('seeded') === 'true') return;

    /* ---- CUSTOMERS ---- */
    DB.set('customers', [
        { id: 'c1', name: 'Kasun Perera',  email: 'kasun@mail.com',    phone: '0712345678', nic: '982341567V', address: 'Colombo 07', role: 'Vehicle Owner', status: 'Active', password: 'Pass@1234', createdAt: '2025-01-10T08:00:00Z' },
        { id: 'c2', name: 'Amali Silva',   email: 'amali@mail.com',    phone: '0778901234', nic: '895671234V', address: 'Kandy',      role: 'Vehicle Owner', status: 'Active', password: 'Pass@1234', createdAt: '2025-02-15T10:00:00Z' },
        { id: 'c3', name: 'Nimal Garage',  email: 'nimal@garage.lk',   phone: '0751234567', nic: '198756789V', address: 'Gampaha',    role: 'Garage Owner',  status: 'Active', password: 'Pass@1234', createdAt: '2025-03-05T09:00:00Z' },
        { id: 'c4', name: 'Ruwan Fernando',email: 'ruwan@mail.com',    phone: '0763456789', nic: '901234567V', address: 'Negombo',    role: 'Vehicle Owner', status: 'Active', password: 'Pass@1234', createdAt: '2025-04-01T11:00:00Z' },
        { id: 'c5', name: 'Speed Auto',    email: 'speed@auto.lk',     phone: '0112456789', nic: '198812345V', address: 'Colombo 10', role: 'Garage Owner',  status: 'Active', password: 'Pass@1234', createdAt: '2025-01-20T08:00:00Z' },
    ]);

    /* ---- VEHICLES ---- */
    DB.set('vehicles', [
        { id: 'v1', plate: 'WP-1234',  make: 'Toyota',  model: 'Vitz',    year: '2018', type: 'Car',        customerId: 'c1', customerName: 'Kasun Perera',   color: 'White',  engine: '1.0L',        status: 'Active',     insurance: '2026-06-30', createdAt: '2025-01-12T08:00:00Z' },
        { id: 'v2', plate: 'CP-5678',  make: 'Honda',   model: 'Civic',   year: '2020', type: 'Car',        customerId: 'c2', customerName: 'Amali Silva',     color: 'Silver', engine: '1.5L Turbo',  status: 'In Service', insurance: '2026-03-15', createdAt: '2025-02-20T10:00:00Z' },
        { id: 'v3', plate: 'NW-9012',  make: 'Bajaj',   model: 'Pulsar',  year: '2019', type: 'Motorcycle', customerId: 'c1', customerName: 'Kasun Perera',   color: 'Black',  engine: '150cc',       status: 'Active',     insurance: '2025-11-01', createdAt: '2025-03-10T09:00:00Z' },
        { id: 'v4', plate: 'SG-3344',  make: 'Suzuki',  model: 'Alto',    year: '2021', type: 'Car',        customerId: 'c4', customerName: 'Ruwan Fernando', color: 'Red',    engine: '0.8L',        status: 'Active',     insurance: '2026-12-01', createdAt: '2025-04-05T08:00:00Z' },
        { id: 'v5', plate: 'WP-7788',  make: 'Nissan',  model: 'Sunny',   year: '2017', type: 'Car',        customerId: 'c2', customerName: 'Amali Silva',     color: 'Blue',   engine: '1.6L',        status: 'Active',     insurance: '2025-09-30', createdAt: '2025-05-01T08:00:00Z' },
    ]);

    /* ---- SERVICES ---- */
    DB.set('services', [
        { id: 's1', name: 'Full Service',      category: 'Routine Maintenance', price: '4500',  duration: '3 hours',  vehicleTypes: ['Car','Van','SUV'],      warranty: '3 months',  description: 'Complete vehicle inspection, oil change and fluid top-up.', why: 'Keeps engine in peak condition and prevents costly breakdowns.', status: 'Active', createdAt: '2025-01-01T08:00:00Z' },
        { id: 's2', name: 'Brake Repair',      category: 'Repairs',             price: '6500',  duration: '2 hours',  vehicleTypes: ['Car','Van','Truck','SUV'],warranty: '6 months',  description: 'Brake pad replacement and disc inspection.', why: 'Faulty brakes are a safety hazard. Regular checks save lives.', status: 'Active', createdAt: '2025-01-01T08:00:00Z' },
        { id: 's3', name: 'AC Repair',         category: 'Repairs',             price: '8000',  duration: '4 hours',  vehicleTypes: ['Car','Van','SUV'],      warranty: '3 months',  description: 'Air conditioning system inspection and refrigerant recharge.', why: 'Comfortable driving and prevents heat-related engine issues.', status: 'Active', createdAt: '2025-01-01T08:00:00Z' },
        { id: 's4', name: 'Tire Change',       category: 'Routine Maintenance', price: '2500',  duration: '1 hour',   vehicleTypes: ['Car','Van','Truck','SUV','Motorcycle'], warranty: '', description: 'Tire rotation and replacement with balancing.', why: 'Even wear extends tire life and improves fuel efficiency.', status: 'Active', createdAt: '2025-01-01T08:00:00Z' },
        { id: 's5', name: 'Engine Diagnostic', category: 'Diagnostics',         price: '3500',  duration: '1.5 hours',vehicleTypes: ['Car','Van','SUV','Truck'],warranty: '',        description: 'Full OBD-II scan and fault code analysis.', why: 'Identifies hidden issues before they become expensive repairs.', status: 'Active', createdAt: '2025-01-01T08:00:00Z' },
        { id: 's6', name: 'Emergency Tow',     category: 'Emergency Services',  price: '5000',  duration: 'Variable', vehicleTypes: ['Car','Motorcycle','Van','Truck','SUV'], warranty: '', description: 'Roadside assistance and towing service.', why: 'Get you back on the road or safely to a garage quickly.', status: 'Active', createdAt: '2025-01-01T08:00:00Z' },
    ]);

    /* ---- BOOKINGS ---- */
    DB.set('bookings', [
        { id: 'b1', bookingNo: 'BK-0001', customerId: 'c1', customerName: 'Kasun Perera',   vehicleId: 'v1', vehicle: 'WP-1234 Toyota Vitz',   serviceId: 's1', service: 'Full Service',      servicePrice: '4500', date: '2026-03-05', time: '09:00', status: 'Confirmed',   notes: '',                     createdAt: '2026-02-20T08:00:00Z' },
        { id: 'b2', bookingNo: 'BK-0002', customerId: 'c2', customerName: 'Amali Silva',     vehicleId: 'v2', vehicle: 'CP-5678 Honda Civic',   serviceId: 's3', service: 'AC Repair',         servicePrice: '8000', date: '2026-03-08', time: '10:30', status: 'Pending',     notes: 'AC not cooling at all.',createdAt: '2026-02-22T09:00:00Z' },
        { id: 'b3', bookingNo: 'BK-0003', customerId: 'c1', customerName: 'Kasun Perera',   vehicleId: 'v3', vehicle: 'NW-9012 Bajaj Pulsar', serviceId: 's4', service: 'Tire Change',       servicePrice: '2500', date: '2026-02-25', time: '14:00', status: 'Completed',   notes: '',                     createdAt: '2026-02-18T10:00:00Z' },
        { id: 'b4', bookingNo: 'BK-0004', customerId: 'c4', customerName: 'Ruwan Fernando', vehicleId: 'v4', vehicle: 'SG-3344 Suzuki Alto',  serviceId: 's5', service: 'Engine Diagnostic', servicePrice: '3500', date: '2026-03-10', time: '11:00', status: 'Confirmed',   notes: 'Check engine light on.',createdAt: '2026-02-24T08:00:00Z' },
        { id: 'b5', bookingNo: 'BK-0005', customerId: 'c2', customerName: 'Amali Silva',     vehicleId: 'v5', vehicle: 'WP-7788 Nissan Sunny', serviceId: 's2', service: 'Brake Repair',     servicePrice: '6500', date: '2026-02-20', time: '09:30', status: 'Completed',   notes: '',                     createdAt: '2026-02-10T08:00:00Z' },
    ]);

    /* ---- INVOICES ---- */
    DB.set('invoices', [
        { id: 'i1', invoiceNo: 'INV-0001', bookingId: 'b3', customerId: 'c1', customerName: 'Kasun Perera', vehicle: 'NW-9012 Bajaj Pulsar', service: 'Tire Change',   parts: '2× Pirelli Tyres', amount: '2500', tax: '375',  total: '2875',  status: 'Paid',    paymentMethod: 'Cash',        date: '2026-02-25', createdAt: '2026-02-25T16:00:00Z' },
        { id: 'i2', invoiceNo: 'INV-0002', bookingId: 'b5', customerId: 'c2', customerName: 'Amali Silva',  vehicle: 'WP-7788 Nissan Sunny', service: 'Brake Repair', parts: 'Brembo brake pads', amount: '6500', tax: '975',  total: '7475',  status: 'Paid',    paymentMethod: 'Credit Card', date: '2026-02-20', createdAt: '2026-02-20T17:00:00Z' },
        { id: 'i3', invoiceNo: 'INV-0003', bookingId: '',   customerId: 'c4', customerName: 'Ruwan Fernando',vehicle: 'SG-3344 Suzuki Alto', service: 'Full Service', parts: 'Engine oil 5L',    amount: '4500', tax: '675',  total: '5175',  status: 'Pending', paymentMethod: 'Cash',        date: '2026-02-15', createdAt: '2026-02-15T12:00:00Z' },
    ]);

    /* ---- FEEDBACKS ---- */
    DB.set('feedbacks', [
        { id: 'f1', customerId: 'c1', customerName: 'Kasun Perera',   garageId: 'c3', garageName: 'Nimal Garage', rating: 5, comment: 'Excellent service! Very professional and completed on time. Will definitely come back.',                          status: 'Published', createdAt: '2026-02-26T09:00:00Z' },
        { id: 'f2', customerId: 'c2', customerName: 'Amali Silva',     garageId: 'c3', garageName: 'Nimal Garage', rating: 4, comment: 'Good service overall but waited a bit longer than expected. Staff were polite and explained everything clearly.', status: 'Published', createdAt: '2026-02-25T14:00:00Z' },
        { id: 'f3', customerId: 'c4', customerName: 'Ruwan Fernando', garageId: 'c5', garageName: 'Speed Auto',    rating: 5, comment: 'Speed Auto is incredible! Fixed my car in record time. Highly recommended for everyone.',                       status: 'Published', createdAt: '2026-02-24T10:00:00Z' },
        { id: 'f4', customerId: 'c2', customerName: 'Amali Silva',     garageId: 'c5', garageName: 'Speed Auto',    rating: 3, comment: 'Average experience. The work was done but the price felt a bit high for what was offered.',                     status: 'Pending',   createdAt: '2026-02-23T16:00:00Z' },
    ]);

    localStorage.setItem('seeded', 'true');
}

// Run seed on every page load (only populates once)
seedDemoData();


// ============================================================
// 18. TOPBAR GREETING
// ============================================================
/**
 * Set greeting text and date in the topbar.
 * @param {string} [greetingId='greeting']
 * @param {string} [dateId='todayDate']
 */
function initTopbar(greetingId = 'greeting', dateId = 'todayDate') {
    Auth.setAvatarUI();

    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Good morning! ☀️' : hour < 17 ? 'Good afternoon! 👋' : 'Good evening! 🌙';

    const greetEl = document.getElementById(greetingId);
    if (greetEl) greetEl.textContent = greet;

    const dateEl = document.getElementById(dateId);
    if (dateEl) dateEl.textContent = new Date().toLocaleDateString(DATE_LOCALE, {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
}

// Auto-run topbar init if elements exist
document.addEventListener('DOMContentLoaded', () => {
    initTopbar();
});


// ============================================================
// 19. SEARCH DEBOUNCE
// ============================================================
/**
 * Returns a debounced version of fn.
 * @param {Function} fn
 * @param {number}   delay  ms
 * @returns {Function}
 */
function debounce(fn, delay = 250) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}


// ============================================================
// 20. CONFIRM DIALOG WRAPPER
// ============================================================
/**
 * Show a confirm dialog. Returns boolean.
 * @param {string} message
 * @returns {boolean}
 */
function confirmAction(message) {
    return window.confirm(message);
}


// ============================================================
// END OF script.js
// ============================================================