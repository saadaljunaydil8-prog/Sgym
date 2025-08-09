// Main website JavaScript
const registrationForm = document.getElementById('registrationForm');
const successModal = document.getElementById('successModal');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
});

// Event Listeners
function setupEventListeners() {
    if (registrationForm) {
        registrationForm.addEventListener('submit', handleRegistration);
        
        // Real-time form validation
        const inputs = registrationForm.querySelectorAll('input, select');
        inputs.forEach(input => {
            input.addEventListener('blur', validateField);
            input.addEventListener('input', clearError);
        });
    }
}

// Smooth scroll to section
function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    const headerHeight = document.querySelector('.header').offsetHeight;
    const targetPosition = section.offsetTop - headerHeight - 20;
    
    window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
    });
}

// Form validation functions
function validateField(event) {
    const field = event.target;
    const fieldName = field.name;
    const value = field.value.trim();
    
    clearError(event);
    
    switch(fieldName) {
        case 'name':
            if (!value) {
                showError(fieldName, 'Name is required');
            } else if (value.length < 2) {
                showError(fieldName, 'Name must be at least 2 characters');
            } else if (!/^[a-zA-Z\s]+$/.test(value)) {
                showError(fieldName, 'Name can only contain letters and spaces');
            }
            break;
            
        case 'email':
            if (!value) {
                showError(fieldName, 'Email is required');
            } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                showError(fieldName, 'Please enter a valid email address');
            }
            break;
            
        case 'password':
            if (!value) {
                showError(fieldName, 'Password is required');
            } else if (value.length < 6) {
                showError(fieldName, 'Password must be at least 6 characters');
            }
            break;
            
        case 'age':
            if (!value) {
                showError(fieldName, 'Age is required');
            } else if (value < 16 || value > 80) {
                showError(fieldName, 'Age must be between 16 and 80');
            }
            break;
            
        case 'gender':
            if (!value) {
                showError(fieldName, 'Please select your gender');
            }
            break;
            
        case 'height':
            if (!value) {
                showError(fieldName, 'Height is required');
            } else if (value < 100 || value > 250) {
                showError(fieldName, 'Height must be between 100 and 250 cm');
            }
            break;
            
        case 'weight':
            if (!value) {
                showError(fieldName, 'Weight is required');
            } else if (value < 30 || value > 300) {
                showError(fieldName, 'Weight must be between 30 and 300 kg');
            }
            break;
    }
}

function showError(fieldName, message) {
    const errorElement = document.getElementById(fieldName + 'Error');
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }
    
    const field = document.getElementById(fieldName) || document.querySelector(`[name="${fieldName}"]`);
    if (field) {
        field.style.borderColor = '#dc3545';
    }
}

function clearError(event) {
    const field = event.target;
    const fieldName = field.name;
    const errorElement = document.getElementById(fieldName + 'Error');
    
    if (errorElement) {
        errorElement.textContent = '';
        errorElement.style.display = 'none';
    }
    
    field.style.borderColor = '#404040';
}

// Form submission handler
async function handleRegistration(event) {
    event.preventDefault();
    
    // Validate all fields
    const formData = new FormData(registrationForm);
    const data = Object.fromEntries(formData.entries());
    
    // Check if subscription type is selected
    if (!data.subscription_type) {
        showError('subscription', 'Please select a subscription plan');
        return;
    }
    
    // Validate all required fields
    let isValid = true;
    const requiredFields = ['name', 'email', 'password', 'age', 'gender', 'height', 'weight'];
    
    requiredFields.forEach(field => {
        if (!data[field] || data[field].trim() === '') {
            showError(field, `${field.charAt(0).toUpperCase() + field.slice(1)} is required`);
            isValid = false;
        }
    });
    
    if (!isValid) return;
    
    // Show loading state
    const submitBtn = registrationForm.querySelector('.submit-btn');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating Account...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showSuccessModal(result);
            registrationForm.reset();
        } else {
            throw new Error(result.error || 'Registration failed');
        }
    } catch (error) {
        console.error('Registration error:', error);
        if (error.message.includes('Email already registered')) {
            showError('email', 'This email is already registered. Try logging in instead.');
        } else {
            alert('Registration failed: ' + error.message);
        }
    } finally {
        // Restore button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Success modal functions
function showSuccessModal(result) {
    const subscriptionNames = {
        '1-month': 'Basic Plan',
        '3-months': 'Standard Plan',
        '1-year': 'Premium Plan'
    };
    
    const planName = subscriptionNames[result.subscription_type] || result.subscription_type;
    
    const message = `Welcome to Sgym! Your account has been created successfully.
    
    Registration Details:
    • Member ID: #${result.user_id}
    • Plan: ${planName}
    • Total Amount: $${result.subscription_price}
    
    📧 ${result.email_sent || 'Welcome email sent to your inbox with your bill!'}
    
    You can now log in to access your member dashboard and start your fitness journey!`;
    
    document.getElementById('successMessage').textContent = message;
    successModal.style.display = 'block';
}

function closeModal() {
    successModal.style.display = 'none';
    // Redirect to customer login after successful registration
    setTimeout(() => {
        window.location.href = '/customer-login';
    }, 1000);
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event.target === successModal) {
        closeModal();
    }
}

// Smooth scrolling for navigation links
document.querySelectorAll('.nav a').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        const targetId = this.getAttribute('href').substring(1);
        scrollToSection(targetId);
    });
});

// Add scroll effect to header
window.addEventListener('scroll', function() {
    const header = document.querySelector('.header');
    if (window.scrollY > 100) {
        header.style.background = 'rgba(26, 26, 26, 0.95)';
        header.style.backdropFilter = 'blur(10px)';
    } else {
        header.style.background = 'linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 100%)';
        header.style.backdropFilter = 'none';
    }
});

// Add loading animation to subscription cards
document.addEventListener('DOMContentLoaded', function() {
    const cards = document.querySelectorAll('.subscription-card');
    cards.forEach((card, index) => {
        card.style.animation = `slideIn 0.5s ease ${index * 0.1}s both`;
    });
    
    const portalCards = document.querySelectorAll('.portal-card');
    portalCards.forEach((card, index) => {
        card.style.animation = `slideIn 0.5s ease ${index * 0.15}s both`;
    });
});

// BMI Calculator (bonus feature)
function calculateBMI(weight, height) {
    const heightInMeters = height / 100;
    const bmi = weight / (heightInMeters * heightInMeters);
    return Math.round(bmi * 10) / 10;
}

function getBMICategory(bmi) {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal weight';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
}