// Admin Dashboard JavaScript
let currentAdmin = null;
let employees = [];
let members = [];

// Initialize dashboard
document.addEventListener('DOMContentLoaded', async function() {
    await checkAuthentication();
    await loadDashboardData();
    setupNavigation();
    setupEventListeners();
});

// Check if user is authenticated as admin
async function checkAuthentication() {
    try {
        const response = await fetch('/api/session');
        if (!response.ok) {
            window.location.href = '/admin';
            return;
        }
        
        const result = await response.json();
        if (result.user.role !== 'admin') {
            window.location.href = '/admin';
            return;
        }
        
        currentAdmin = result.user;
    } catch (error) {
        console.error('Authentication check failed:', error);
        window.location.href = '/admin';
    }
}

// Load all dashboard data
async function loadDashboardData() {
    await Promise.all([
        loadEmployees(),
        loadMembers(),
        updateDashboardStats()
    ]);
}

// Load employees
async function loadEmployees() {
    try {
        const response = await fetch('/api/admin/employees');
        const result = await response.json();
        
        if (response.ok) {
            employees = result.employees;
            displayEmployees();
        } else {
            throw new Error(result.error || 'Failed to load employees');
        }
    } catch (error) {
        console.error('Error loading employees:', error);
        document.getElementById('employeesList').innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-triangle"></i>
                Failed to load employees: ${error.message}
            </div>
        `;
    }
}

// Load members
async function loadMembers() {
    try {
        const response = await fetch('/api/users');
        const result = await response.json();
        
        if (response.ok) {
            members = result.users;
            displayMembers();
        } else {
            throw new Error(result.error || 'Failed to load members');
        }
    } catch (error) {
        console.error('Error loading members:', error);
        document.getElementById('membersList').innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-triangle"></i>
                Failed to load members: ${error.message}
            </div>
        `;
    }
}

// Update dashboard statistics
function updateDashboardStats() {
    // Total members
    document.getElementById('totalMembers').textContent = members.length;
    
    // Total employees
    document.getElementById('totalEmployees').textContent = employees.length;
    
    // Calculate monthly revenue (approximate)
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const monthlyRevenue = members.filter(member => {
        const registrationDate = new Date(member.registration_date);
        return registrationDate.getMonth() === currentMonth && 
               registrationDate.getFullYear() === currentYear;
    }).reduce((total, member) => total + member.subscription_price, 0);
    
    document.getElementById('monthlyRevenue').textContent = `$${monthlyRevenue}`;
    
    // Expiring soon (next 7 days)
    const expiringSoon = members.filter(member => 
        member.days_left <= 7 && member.days_left > 0
    ).length;
    
    document.getElementById('expiringSoon').textContent = expiringSoon;
    
    // Update activity feed
    updateActivityFeed();
}

// Display employees
function displayEmployees() {
    const employeesList = document.getElementById('employeesList');
    
    if (employees.length === 0) {
        employeesList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-user-tie"></i>
                <h3>No Employees Yet</h3>
                <p>Create your first employee account to get started</p>
                <button onclick="showCreateEmployeeModal()" class="create-btn">
                    <i class="fas fa-plus"></i>
                    Create Employee
                </button>
            </div>
        `;
        return;
    }
    
    employeesList.innerHTML = employees.map(employee => `
        <div class="employee-card">
            <div class="employee-info">
                <div class="employee-avatar">
                    <i class="fas fa-user-tie"></i>
                </div>
                <div class="employee-details">
                    <h3>${employee.name}</h3>
                    <p>${employee.email}</p>
                    <div class="employee-meta">
                        <span class="hire-date">
                            <i class="fas fa-calendar"></i>
                            Hired: ${new Date(employee.hire_date).toLocaleDateString()}
                        </span>
                        <span class="status-badge ${employee.status}">
                            ${capitalizeFirst(employee.status)}
                        </span>
                    </div>
                </div>
            </div>
            <div class="employee-actions">
                <button onclick="viewEmployee(${employee.id})" class="action-btn view">
                    <i class="fas fa-eye"></i>
                </button>
                <button onclick="editEmployee(${employee.id})" class="action-btn edit">
                    <i class="fas fa-edit"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// Display members
function displayMembers() {
    const membersList = document.getElementById('membersList');
    
    if (members.length === 0) {
        membersList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-users"></i>
                <h3>No Members Yet</h3>
                <p>Members will appear here once they register</p>
            </div>
        `;
        return;
    }
    
    membersList.innerHTML = members.map(member => `
        <div class="member-card">
            <div class="member-info">
                <div class="member-avatar">
                    <i class="fas fa-user-circle"></i>
                </div>
                <div class="member-details">
                    <h3>${member.name}</h3>
                    <p>${member.email}</p>
                    <div class="member-meta">
                        <span class="subscription-type">
                            <i class="fas fa-crown"></i>
                            ${getSubscriptionName(member.subscription_type)}
                        </span>
                        <span class="days-remaining ${member.days_left <= 7 ? 'warning' : ''}">
                            <i class="fas fa-clock"></i>
                            ${member.days_left} days left
                        </span>
                    </div>
                </div>
            </div>
            <div class="member-stats">
                <div class="stat-item">
                    <div class="stat-label">Age</div>
                    <div class="stat-value">${member.age}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-label">Plan</div>
                    <div class="stat-value">$${member.subscription_price}</div>
                </div>
                <div class="stat-item">
                    <div class="stat-label">Status</div>
                    <div class="stat-value">
                        <span class="status-badge ${member.days_left > 0 ? 'active' : 'expired'}">
                            ${member.days_left > 0 ? 'Active' : 'Expired'}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Setup navigation
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const contentSections = document.querySelectorAll('.content-section');
    
    navItems.forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Remove active class from all nav items and sections
            navItems.forEach(nav => nav.classList.remove('active'));
            contentSections.forEach(section => section.classList.remove('active'));
            
            // Add active class to clicked nav item
            this.classList.add('active');
            
            // Show corresponding section
            const targetSection = this.getAttribute('href').substring(1);
            const section = document.getElementById(targetSection);
            if (section) {
                section.classList.add('active');
                
                // Load database data when database section is opened
                if (targetSection === 'database') {
                    loadDatabaseData();
                }
            }
        });
    });
}

// Setup event listeners
function setupEventListeners() {
    // Create employee form
    document.getElementById('createEmployeeForm').addEventListener('submit', handleCreateEmployee);
    
    // Member search
    document.getElementById('memberSearch').addEventListener('input', handleMemberSearch);
    
    // Email configuration form
    document.getElementById('emailConfigForm').addEventListener('submit', handleEmailConfig);
    
    // Test email form
    document.getElementById('testEmailForm').addEventListener('submit', handleTestEmail);
}

// Show create employee modal
function showCreateEmployeeModal() {
    document.getElementById('createEmployeeModal').style.display = 'block';
}

// Close create employee modal
function closeCreateEmployeeModal() {
    document.getElementById('createEmployeeModal').style.display = 'none';
    document.getElementById('createEmployeeForm').reset();
}

// Handle create employee
async function handleCreateEmployee(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());
    
    const createBtn = document.querySelector('.create-employee-btn');
    const originalText = createBtn.innerHTML;
    createBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating...';
    createBtn.disabled = true;
    
    try {
        const response = await fetch('/api/admin/employees', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showSuccessMessage(`Employee "${data.name}" created successfully! They can now log in with their email and password.`);
            closeCreateEmployeeModal();
            await loadEmployees();
            updateDashboardStats();
        } else {
            throw new Error(result.error || 'Failed to create employee');
        }
    } catch (error) {
        console.error('Create employee error:', error);
        alert('Failed to create employee: ' + error.message);
    } finally {
        createBtn.innerHTML = originalText;
        createBtn.disabled = false;
    }
}

// Handle member search
function handleMemberSearch(event) {
    const searchTerm = event.target.value.toLowerCase();
    const memberCards = document.querySelectorAll('.member-card');
    
    memberCards.forEach(card => {
        const memberName = card.querySelector('h3').textContent.toLowerCase();
        const memberEmail = card.querySelector('p').textContent.toLowerCase();
        
        if (memberName.includes(searchTerm) || memberEmail.includes(searchTerm)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Update activity feed
function updateActivityFeed() {
    const activityFeed = document.getElementById('activityFeed');
    const activities = [];
    
    // Add recent member registrations
    const recentMembers = members
        .sort((a, b) => new Date(b.registration_date) - new Date(a.registration_date))
        .slice(0, 5);
    
    recentMembers.forEach(member => {
        activities.push({
            icon: 'fa-user-plus',
            text: `${member.name} joined Sgym`,
            date: new Date(member.registration_date).toLocaleDateString(),
            type: 'member'
        });
    });
    
    // Add recent employee additions
    const recentEmployees = employees
        .sort((a, b) => new Date(b.hire_date) - new Date(a.hire_date))
        .slice(0, 3);
    
    recentEmployees.forEach(employee => {
        activities.push({
            icon: 'fa-user-tie',
            text: `${employee.name} added as employee`,
            date: new Date(employee.hire_date).toLocaleDateString(),
            type: 'employee'
        });
    });
    
    // Sort activities by date and display
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (activities.length === 0) {
        activityFeed.innerHTML = `
            <div class="activity-item">
                <i class="fas fa-info-circle"></i>
                <div class="activity-content">
                    <div class="activity-text">No recent activity</div>
                    <div class="activity-date">System ready</div>
                </div>
            </div>
        `;
    } else {
        activityFeed.innerHTML = activities.slice(0, 10).map(activity => `
            <div class="activity-item">
                <i class="fas ${activity.icon}"></i>
                <div class="activity-content">
                    <div class="activity-text">${activity.text}</div>
                    <div class="activity-date">${activity.date}</div>
                </div>
            </div>
        `).join('');
    }
}

// Show success message
function showSuccessMessage(message) {
    document.getElementById('successMessage').textContent = message;
    document.getElementById('successModal').style.display = 'block';
}

// Close success modal
function closeSuccessModal() {
    document.getElementById('successModal').style.display = 'none';
}

// View employee (placeholder)
function viewEmployee(employeeId) {
    const employee = employees.find(emp => emp.id === employeeId);
    if (employee) {
        alert(`Employee Details:\nName: ${employee.name}\nEmail: ${employee.email}\nHired: ${new Date(employee.hire_date).toLocaleDateString()}\nStatus: ${employee.status}`);
    }
}

// Edit employee (placeholder)
function editEmployee(employeeId) {
    alert('Edit employee functionality coming soon!');
}

// Get subscription name
function getSubscriptionName(type) {
    const names = {
        '1-month': 'Basic Plan',
        '3-months': 'Standard Plan',
        '1-year': 'Premium Plan'
    };
    return names[type] || type;
}

// Logout function
async function logout() {
    try {
        const response = await fetch('/api/logout', { method: 'POST' });
        if (response.ok) {
            window.location.href = '/';
        } else {
            throw new Error('Logout failed');
        }
    } catch (error) {
        console.error('Logout error:', error);
        alert('Logout failed. Please try again.');
    }
}

// Helper function to capitalize first letter
function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Load database data
async function loadDatabaseData() {
    try {
        const response = await fetch('/api/admin/database');
        const result = await response.json();
        
        if (response.ok) {
            displayDatabaseData(result);
        } else {
            throw new Error('Failed to load database data');
        }
    } catch (error) {
        console.error('Error loading database:', error);
        document.getElementById('databaseTables').innerHTML = `
            <div class="error-message">
                <i class="fas fa-exclamation-triangle"></i>
                Failed to load database data: ${error.message}
            </div>
        `;
    }
}

// Display database data
function displayDatabaseData(data) {
    const container = document.getElementById('databaseTables');
    
    let html = '';
    
    Object.keys(data).forEach(tableName => {
        const tableData = data[tableName];
        
        if (tableData.error) {
            html += `
                <div class="database-table">
                    <h3>${tableName} Table</h3>
                    <div class="error-message">Error: ${tableData.error}</div>
                </div>
            `;
            return;
        }
        
        html += `
            <div class="database-table">
                <div class="table-header">
                    <h3>${tableName} Table</h3>
                    <span class="record-count">${tableData.count} records</span>
                </div>
                
                <div class="table-container">
                    <table class="data-table">
        `;
        
        if (tableData.data && tableData.data.length > 0) {
            // Table headers
            const headers = Object.keys(tableData.data[0]);
            html += '<thead><tr>';
            headers.forEach(header => {
                html += `<th>${header}</th>`;
            });
            html += '</tr></thead>';
            
            // Table body
            html += '<tbody>';
            tableData.data.forEach(row => {
                html += '<tr>';
                headers.forEach(header => {
                    let value = row[header];
                    
                    // Format special fields
                    if (header === 'password') {
                        value = '••••••••';
                    } else if (header.includes('date')) {
                        value = new Date(value).toLocaleString();
                    } else if (value === null) {
                        value = '<em>null</em>';
                    }
                    
                    html += `<td>${value}</td>`;
                });
                html += '</tr>';
            });
            html += '</tbody>';
        } else {
            html += '<tbody><tr><td colspan="100%">No records found</td></tr></tbody>';
        }
        
        html += `
                    </table>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Handle email configuration
async function handleEmailConfig(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());
    
    const configBtn = document.querySelector('.config-btn');
    const originalText = configBtn.innerHTML;
    configBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Testing...';
    configBtn.disabled = true;
    
    try {
        const response = await fetch('/api/admin/email-config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showSuccessMessage('✅ Email configuration saved and tested successfully! Customers will now receive welcome emails when they register.');
        } else {
            throw new Error(result.error || 'Failed to configure email');
        }
    } catch (error) {
        console.error('Email config error:', error);
        alert('❌ Email configuration failed: ' + error.message);
    } finally {
        configBtn.innerHTML = originalText;
        configBtn.disabled = false;
    }
}

// Handle test email
async function handleTestEmail(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());
    
    const testBtn = document.querySelector('.test-btn');
    const originalText = testBtn.innerHTML;
    testBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    testBtn.disabled = true;
    
    try {
        const response = await fetch('/api/admin/test-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showSuccessMessage(`✅ Test email sent successfully to ${data.testEmail}! Check the inbox for a sample welcome email with bill.`);
            document.getElementById('testEmailForm').reset();
        } else {
            throw new Error(result.error || 'Failed to send test email');
        }
    } catch (error) {
        console.error('Test email error:', error);
        alert('❌ Failed to send test email: ' + error.message);
    } finally {
        testBtn.innerHTML = originalText;
        testBtn.disabled = false;
    }
}

// Clear all members function
async function clearAllMembers() {
    const confirmed = confirm('⚠️ WARNING: This will permanently delete ALL members from the database!\n\nThis action cannot be undone. Are you sure you want to continue?');
    
    if (!confirmed) return;
    
    // Double confirmation for safety
    const doubleConfirm = confirm('🚨 FINAL CONFIRMATION: This will delete ALL customer records, subscriptions, and member data.\n\nAre you absolutely sure?');
    
    if (!doubleConfirm) return;
    
    try {
        console.log('Attempting to clear members...');
        
        const response = await fetch('/api/admin/clear-members', {
            method: 'DELETE',
            headers: { 
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            credentials: 'same-origin'
        });
        
        console.log('Response status:', response.status);
        console.log('Response headers:', response.headers);
        
        // Check if response is actually JSON
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const textResponse = await response.text();
            console.error('Expected JSON but got:', textResponse);
            throw new Error('Server returned non-JSON response. Please check if you are logged in as admin.');
        }
        
        const result = await response.json();
        console.log('API response:', result);
        
        if (response.ok) {
            alert(`✅ Success: ${result.message}\n\nDeleted ${result.deletedCount} members from the database.`);
            
            // Refresh the members list and dashboard stats
            loadMembers();
            loadDashboardStats();
        } else {
            throw new Error(result.error || 'Failed to clear members');
        }
    } catch (error) {
        console.error('Clear members error:', error);
        
        if (error.message.includes('JSON')) {
            alert('❌ Authentication Error: Please refresh the page and log in again as admin.');
        } else {
            alert('❌ Failed to clear members: ' + error.message);
        }
    }
}

// Close modals when clicking outside
window.onclick = function(event) {
    const createModal = document.getElementById('createEmployeeModal');
    const successModal = document.getElementById('successModal');
    
    if (event.target === createModal) {
        closeCreateEmployeeModal();
    }
    if (event.target === successModal) {
        closeSuccessModal();
    }
}
