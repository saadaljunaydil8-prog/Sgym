// Customer Dashboard JavaScript
let currentUser = null;

// Initialize dashboard
document.addEventListener('DOMContentLoaded', async function() {
    await checkAuthentication();
    await loadUserProfile();
    setupNavigation();
    setupNotifications();
});

// Check if user is authenticated
async function checkAuthentication() {
    try {
        const response = await fetch('/api/session');
        if (!response.ok) {
            window.location.href = '/customer-login';
            return;
        }
        
        const result = await response.json();
        if (result.user.role !== 'customer') {
            window.location.href = '/customer-login';
            return;
        }
        
        currentUser = result.user;
        document.getElementById('userName').textContent = currentUser.name;
    } catch (error) {
        console.error('Authentication check failed:', error);
        window.location.href = '/customer-login';
    }
}

// Load user profile data
async function loadUserProfile() {
    try {
        const response = await fetch('/api/customer/profile');
        const result = await response.json();
        
        if (response.ok) {
            updateDashboardData(result.user);
        } else {
            throw new Error(result.error || 'Failed to load profile');
        }
    } catch (error) {
        console.error('Error loading profile:', error);
        showNotification('Failed to load profile data', 'error');
    }
}

// Update dashboard with user data
function updateDashboardData(user) {
    // Calculate BMI
    const heightInMeters = user.height / 100;
    const bmi = (user.weight / (heightInMeters * heightInMeters)).toFixed(1);
    
    // Format dates
    const joinDate = new Date(user.registration_date).toLocaleDateString();
    const startDate = new Date(user.subscription_start).toLocaleDateString();
    const endDate = new Date(user.subscription_end).toLocaleDateString();
    
    // Get subscription display name
    const subscriptionNames = {
        '1-month': 'Basic Plan',
        '3-months': 'Standard Plan',
        '1-year': 'Premium Plan'
    };
    
    // Update dashboard elements
    document.getElementById('planName').textContent = subscriptionNames[user.subscription_type] || user.subscription_type;
    document.getElementById('daysRemaining').textContent = `${user.days_left} days`;
    document.getElementById('expiryDate').textContent = `Expires: ${endDate}`;
    
    // Update stats
    document.getElementById('userAge').textContent = user.age;
    document.getElementById('userHeight').textContent = user.height;
    document.getElementById('userWeight').textContent = user.weight;
    document.getElementById('userBMI').textContent = bmi;
    
    // Update activity dates
    document.getElementById('joinDate').textContent = joinDate;
    document.getElementById('subscriptionDate').textContent = startDate;
    
    // Update subscription section
    document.getElementById('currentPlan').textContent = subscriptionNames[user.subscription_type];
    document.getElementById('currentPrice').textContent = `$${user.subscription_price}`;
    document.getElementById('startDate').textContent = startDate;
    document.getElementById('remainingDays').textContent = `${user.days_left} days`;
    document.getElementById('endDate').textContent = endDate;
    
    // Update profile section
    document.getElementById('profileName').textContent = user.name;
    document.getElementById('profileEmail').textContent = user.email;
    document.getElementById('profileAge').textContent = user.age;
    document.getElementById('profileGender').textContent = capitalizeFirst(user.gender);
    document.getElementById('profileHeight').textContent = `${user.height} cm`;
    document.getElementById('profileWeight').textContent = `${user.weight} kg`;
    document.getElementById('profileJoinDate').textContent = joinDate;
    
    // Update subscription status
    const statusElement = document.getElementById('planStatus');
    if (user.days_left > 0) {
        statusElement.innerHTML = '<span class="status-badge active">Active</span>';
    } else {
        statusElement.innerHTML = '<span class="status-badge expired">Expired</span>';
    }
    
    // Update notifications
    updateNotifications(user);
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
            }
        });
    });
}

// Setup notifications
function setupNotifications(user) {
    let notificationCount = 0;
    
    // Check for expiring subscription
    if (user && user.days_left <= 7 && user.days_left > 0) {
        notificationCount++;
    }
    
    // Check for expired subscription
    if (user && user.days_left <= 0) {
        notificationCount++;
    }
    
    document.getElementById('notificationCount').textContent = notificationCount;
}

// Update notifications based on user data
function updateNotifications(user) {
    setupNotifications(user);
    
    // Show notification messages
    if (user.days_left <= 7 && user.days_left > 0) {
        showNotification(`Your subscription expires in ${user.days_left} days. Consider upgrading!`, 'warning');
    } else if (user.days_left <= 0) {
        showNotification('Your subscription has expired. Please upgrade to continue using our services.', 'error');
    }
}

// Upgrade subscription
async function upgradeSubscription() {
    const selectedPlan = document.querySelector('input[name="upgrade_plan"]:checked');
    
    if (!selectedPlan) {
        showNotification('Please select a plan to upgrade to.', 'error');
        return;
    }
    
    const upgradeBtn = document.querySelector('.upgrade-btn');
    const originalText = upgradeBtn.innerHTML;
    upgradeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    upgradeBtn.disabled = true;
    
    try {
        const response = await fetch('/api/customer/upgrade', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription_type: selectedPlan.value })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showUpgradeSuccess(result);
            await loadUserProfile(); // Refresh data
        } else {
            throw new Error(result.error || 'Upgrade failed');
        }
    } catch (error) {
        console.error('Upgrade error:', error);
        showNotification('Upgrade failed: ' + error.message, 'error');
    } finally {
        upgradeBtn.innerHTML = originalText;
        upgradeBtn.disabled = false;
    }
}

// Show upgrade success modal
function showUpgradeSuccess(result) {
    const subscriptionNames = {
        '1-month': 'Basic Plan',
        '3-months': 'Standard Plan',
        '1-year': 'Premium Plan'
    };
    
    const message = `Congratulations! You have successfully upgraded to the ${subscriptionNames[result.subscription_type] || 'new plan'}. 
    
    Total Amount: $${result.subscription_price}
    
    Your new subscription is now active and you can enjoy all the benefits immediately!`;
    
    document.getElementById('upgradeMessage').textContent = message;
    document.getElementById('upgradeModal').style.display = 'block';
}

// Close upgrade modal
function closeUpgradeModal() {
    document.getElementById('upgradeModal').style.display = 'none';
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
        showNotification('Logout failed. Please try again.', 'error');
    }
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${getNotificationIcon(type)}"></i>
            <span>${message}</span>
            <button onclick="this.parentElement.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    // Add styles if not exists
    if (!document.getElementById('notification-styles')) {
        const styles = document.createElement('style');
        styles.id = 'notification-styles';
        styles.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                background: var(--secondary-black);
                border: 2px solid var(--light-black);
                border-radius: 10px;
                padding: 1rem;
                max-width: 400px;
                z-index: 10000;
                animation: slideInRight 0.3s ease;
            }
            .notification.success { border-color: var(--success-green); }
            .notification.error { border-color: var(--danger-red); }
            .notification.warning { border-color: var(--warning-orange); }
            .notification-content {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                color: var(--text-white);
            }
            .notification-content i:first-child {
                color: var(--primary-yellow);
            }
            .notification-content button {
                background: none;
                border: none;
                color: var(--text-gray);
                cursor: pointer;
                margin-left: auto;
            }
            @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(styles);
    }
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

// Get notification icon based on type
function getNotificationIcon(type) {
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    return icons[type] || icons.info;
}

// Helper function to capitalize first letter
function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// Close modal when clicking outside
window.onclick = function(event) {
    const upgradeModal = document.getElementById('upgradeModal');
    if (event.target === upgradeModal) {
        closeUpgradeModal();
    }
}


