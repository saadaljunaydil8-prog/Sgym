const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const session = require('express-session');
const bcrypt = require('bcrypt');
const { sendWelcomeEmail, testEmailConfig } = require('./emailService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Session configuration
app.use(session({
    secret: 'sgym-secret-key-2024',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Initialize SQLite database
const db = new sqlite3.Database('./sgym_database.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database.');
        initializeDatabase();
    }
});

// Create tables if they don't exist
function initializeDatabase() {
    // Users table (customers)
    const createUsersTable = `
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            age INTEGER NOT NULL,
            gender TEXT NOT NULL,
            height REAL NOT NULL,
            weight REAL NOT NULL,
            subscription_type TEXT NOT NULL,
            subscription_price REAL NOT NULL,
            subscription_start DATE DEFAULT CURRENT_DATE,
            subscription_end DATE NOT NULL,
            registration_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'active'
        )
    `;
    
    // Employees table
    const createEmployeesTable = `
        CREATE TABLE IF NOT EXISTS employees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'employee',
            hire_date DATETIME DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'active'
        )
    `;
    
    // Admin table (you as the owner)
    const createAdminTable = `
        CREATE TABLE IF NOT EXISTS admin (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            created_date DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `;
    
    db.run(createUsersTable, (err) => {
        if (err) console.error('Error creating users table:', err.message);
        else console.log('Users table ready.');
    });
    
    db.run(createEmployeesTable, (err) => {
        if (err) console.error('Error creating employees table:', err.message);
        else console.log('Employees table ready.');
    });
    
    db.run(createAdminTable, (err) => {
        if (err) console.error('Error creating admin table:', err.message);
        else {
            console.log('Admin table ready.');
            createDefaultAdmin();
        }
    });
}

// Create default admin account
function createDefaultAdmin() {
    const defaultUsername = 'admin';
    const defaultPassword = 'sgym2024';
    
    db.get('SELECT * FROM admin WHERE username = ?', [defaultUsername], (err, row) => {
        if (err) {
            console.error('Error checking admin:', err.message);
        } else if (!row) {
            bcrypt.hash(defaultPassword, 10, (err, hash) => {
                if (err) {
                    console.error('Error hashing password:', err.message);
                } else {
                    db.run('INSERT INTO admin (username, password) VALUES (?, ?)', [defaultUsername, hash], (err) => {
                        if (err) {
                            console.error('Error creating admin:', err.message);
                        } else {
                            console.log('Default admin created - Username: admin, Password: sgym2024');
                        }
                    });
                }
            });
        }
    });
}

// Helper function to calculate subscription end date
function calculateSubscriptionEnd(subscriptionType, startDate = new Date()) {
    const start = new Date(startDate);
    let endDate = new Date(start);
    
    switch (subscriptionType) {
        case '1-month':
            endDate.setMonth(endDate.getMonth() + 1);
            break;
        case '3-months':
            endDate.setMonth(endDate.getMonth() + 3);
            break;
        case '1-year':
            endDate.setFullYear(endDate.getFullYear() + 1);
            break;
    }
    
    return endDate.toISOString().split('T')[0]; // Return YYYY-MM-DD format
}

// Authentication middleware
function requireAuth(role = null) {
    return (req, res, next) => {
        if (!req.session.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }
        
        if (role && req.session.user.role !== role && req.session.user.role !== 'admin') {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }
        
        next();
    };
}

// Routes

// Main pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/employee-login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'employee-login.html'));
});

app.get('/customer-login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer-login.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/employee-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'employee-dashboard.html'));
});

app.get('/customer-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer-dashboard.html'));
});

app.get('/admin-dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin-dashboard.html'));
});

// Authentication APIs

// Admin login
app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;
    
    db.get('SELECT * FROM admin WHERE username = ?', [username], (err, admin) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else if (!admin) {
            res.status(401).json({ error: 'Invalid credentials' });
        } else {
            bcrypt.compare(password, admin.password, (err, match) => {
                if (err) {
                    res.status(500).json({ error: 'Authentication error' });
                } else if (!match) {
                    res.status(401).json({ error: 'Invalid credentials' });
                } else {
                    req.session.user = { id: admin.id, username: admin.username, role: 'admin' };
                    res.json({ message: 'Admin login successful', role: 'admin' });
                }
            });
        }
    });
});

// Employee login
app.post('/api/employee/login', (req, res) => {
    const { email, password } = req.body;
    
    db.get('SELECT * FROM employees WHERE email = ? AND status = "active"', [email], (err, employee) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else if (!employee) {
            res.status(401).json({ error: 'Invalid credentials' });
        } else {
            bcrypt.compare(password, employee.password, (err, match) => {
                if (err) {
                    res.status(500).json({ error: 'Authentication error' });
                } else if (!match) {
                    res.status(401).json({ error: 'Invalid credentials' });
                } else {
                    req.session.user = { id: employee.id, email: employee.email, role: 'employee', name: employee.name };
                    res.json({ message: 'Employee login successful', role: 'employee', name: employee.name });
                }
            });
        }
    });
});

// Customer login
app.post('/api/customer/login', (req, res) => {
    const { email, password } = req.body;
    
    db.get('SELECT * FROM users WHERE email = ? AND status = "active"', [email], (err, user) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else if (!user) {
            res.status(401).json({ error: 'Invalid credentials' });
        } else {
            bcrypt.compare(password, user.password, (err, match) => {
                if (err) {
                    res.status(500).json({ error: 'Authentication error' });
                } else if (!match) {
                    res.status(401).json({ error: 'Invalid credentials' });
                } else {
                    req.session.user = { id: user.id, email: user.email, role: 'customer', name: user.name };
                    res.json({ message: 'Customer login successful', role: 'customer', name: user.name });
                }
            });
        }
    });
});

// Logout
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            res.status(500).json({ error: 'Logout failed' });
        } else {
            res.json({ message: 'Logout successful' });
        }
    });
});

// Admin APIs (only admin can access)

// Create employee
app.post('/api/admin/employees', requireAuth('admin'), (req, res) => {
    const { name, email, password } = req.body;
    
    if (!name || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    
    bcrypt.hash(password, 10, (err, hash) => {
        if (err) {
            res.status(500).json({ error: 'Error creating employee' });
        } else {
            const sql = 'INSERT INTO employees (name, email, password) VALUES (?, ?, ?)';
            db.run(sql, [name, email, hash], function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) {
                        res.status(400).json({ error: 'Email already exists' });
                    } else {
                        res.status(500).json({ error: err.message });
                    }
                } else {
                    res.json({ message: 'Employee created successfully', employee_id: this.lastID });
                }
            });
        }
    });
});

// Get all employees
app.get('/api/admin/employees', requireAuth('admin'), (req, res) => {
    const sql = 'SELECT id, name, email, role, hire_date, status FROM employees ORDER BY hire_date DESC';
    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json({ employees: rows });
        }
    });
});

// Customer registration (public)
app.post('/api/register', (req, res) => {
    const { name, email, password, age, gender, height, weight, subscription_type } = req.body;
    
    if (!name || !email || !password || !age || !gender || !height || !weight || !subscription_type) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    
    // Determine subscription price
    let subscription_price;
    switch (subscription_type) {
        case '1-month':
            subscription_price = 250;
            break;
        case '3-months':
            subscription_price = 700;
            break;
        case '1-year':
            subscription_price = 1200;
            break;
        default:
            return res.status(400).json({ error: 'Invalid subscription type' });
    }
    
    const subscription_end = calculateSubscriptionEnd(subscription_type);
    
    bcrypt.hash(password, 10, (err, hash) => {
        if (err) {
            res.status(500).json({ error: 'Registration failed' });
        } else {
            const sql = `
                INSERT INTO users (name, email, password, age, gender, height, weight, subscription_type, subscription_price, subscription_end)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;
            
            db.run(sql, [name, email, hash, age, gender, height, weight, subscription_type, subscription_price, subscription_end], async function(err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) {
                        res.status(400).json({ error: 'Email already registered' });
                    } else {
                        res.status(500).json({ error: err.message });
                    }
                } else {
                    const userId = this.lastID;
                    
                    // Prepare customer data for email
                    const customerData = {
                        id: userId,
                        name,
                        email,
                        age,
                        gender,
                        height,
                        weight,
                        subscription_type,
                        subscription_price,
                        subscription_end
                    };
                    
                    // Send welcome email (don't wait for it to complete)
                    sendWelcomeEmail(customerData).then(result => {
                        if (result.success) {
                            console.log(`📧 Welcome email sent to ${email}`);
                        } else {
                            console.error(`📧 Failed to send email to ${email}:`, result.error);
                        }
                    }).catch(error => {
                        console.error(`📧 Email error for ${email}:`, error);
                    });
                    
                    res.json({
                        message: 'Registration successful!',
                        user_id: userId,
                        subscription_price: subscription_price,
                        email_sent: 'Welcome email is being sent to your inbox'
                    });
                }
            });
        }
    });
});

// Get all users (admin and employee only)
app.get('/api/users', requireAuth(), (req, res) => {
    if (req.session.user.role !== 'admin' && req.session.user.role !== 'employee') {
        return res.status(403).json({ error: 'Access denied' });
    }
    
    const sql = 'SELECT id, name, email, age, gender, height, weight, subscription_type, subscription_price, subscription_start, subscription_end, registration_date, status FROM users ORDER BY registration_date DESC';
    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            // Add days remaining calculation
            const usersWithDaysLeft = rows.map(user => {
                const endDate = new Date(user.subscription_end);
                const today = new Date();
                const daysLeft = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
                return { ...user, days_left: daysLeft };
            });
            res.json({ users: usersWithDaysLeft });
        }
    });
});

// Customer dashboard data
app.get('/api/customer/profile', requireAuth('customer'), (req, res) => {
    const sql = 'SELECT id, name, email, age, gender, height, weight, subscription_type, subscription_price, subscription_start, subscription_end, registration_date FROM users WHERE id = ?';
    db.get(sql, [req.session.user.id], (err, user) => {
        if (err) {
            res.status(500).json({ error: err.message });
        } else if (!user) {
            res.status(404).json({ error: 'User not found' });
        } else {
            const endDate = new Date(user.subscription_end);
            const today = new Date();
            const daysLeft = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24));
            res.json({ user: { ...user, days_left: daysLeft } });
        }
    });
});

// Upgrade subscription
app.post('/api/customer/upgrade', requireAuth('customer'), (req, res) => {
    const { subscription_type } = req.body;
    
    let subscription_price;
    switch (subscription_type) {
        case '1-month':
            subscription_price = 250;
            break;
        case '3-months':
            subscription_price = 700;
            break;
        case '1-year':
            subscription_price = 1200;
            break;
        default:
            return res.status(400).json({ error: 'Invalid subscription type' });
    }
    
    const subscription_end = calculateSubscriptionEnd(subscription_type);
    
    const sql = `
        UPDATE users 
        SET subscription_type = ?, subscription_price = ?, subscription_start = CURRENT_DATE, subscription_end = ?
        WHERE id = ?
    `;
    
    db.run(sql, [subscription_type, subscription_price, subscription_end, req.session.user.id], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
        } else {
            res.json({ message: 'Subscription upgraded successfully', subscription_price });
        }
    });
});

// Check session
app.get('/api/session', (req, res) => {
    if (req.session.user) {
        res.json({ user: req.session.user });
    } else {
        res.status(401).json({ error: 'Not authenticated' });
    }
});

// Database viewer (admin only)
app.get('/api/admin/database', requireAuth('admin'), (req, res) => {
    const queries = [
        { name: 'Users', query: 'SELECT * FROM users' },
        { name: 'Employees', query: 'SELECT * FROM employees' },
        { name: 'Admin', query: 'SELECT id, username, created_date FROM admin' }
    ];
    
    const results = {};
    let completed = 0;
    
    queries.forEach(({ name, query }) => {
        db.all(query, [], (err, rows) => {
            if (err) {
                results[name] = { error: err.message };
            } else {
                results[name] = { data: rows, count: rows.length };
            }
            
            completed++;
            if (completed === queries.length) {
                res.json(results);
            }
        });
    });
});

// Email configuration endpoint (admin only)
app.post('/api/admin/email-config', requireAuth('admin'), (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }
    
    // Update email configuration (in production, you'd want to store this securely)
    const emailService = require('./emailService');
    emailService.EMAIL_CONFIG.auth.user = email;
    emailService.EMAIL_CONFIG.auth.pass = password;
    
    // Test the configuration
    testEmailConfig().then(isValid => {
        if (isValid) {
            res.json({ message: 'Email configuration updated and tested successfully!' });
        } else {
            res.status(400).json({ error: 'Invalid email configuration. Please check your credentials.' });
        }
    }).catch(error => {
        res.status(500).json({ error: 'Failed to test email configuration: ' + error.message });
    });
});

// Test email endpoint (admin only)
app.post('/api/admin/test-email', requireAuth('admin'), async (req, res) => {
    const { testEmail } = req.body;
    
    if (!testEmail) {
        return res.status(400).json({ error: 'Test email address is required' });
    }
    
    // Create test customer data
    const testCustomerData = {
        id: 999,
        name: 'Test Customer',
        email: testEmail,
        age: 25,
        gender: 'male',
        height: 175,
        weight: 70,
        subscription_type: '3-months',
        subscription_price: 700,
        subscription_end: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    };
    
    try {
        const result = await sendWelcomeEmail(testCustomerData);
        if (result.success) {
            res.json({ message: 'Test email sent successfully!', messageId: result.messageId });
        } else {
            res.status(500).json({ error: 'Failed to send test email: ' + result.error });
        }
    } catch (error) {
        res.status(500).json({ error: 'Email test failed: ' + error.message });
    }
});

// Clear all members (admin only)
app.delete('/api/admin/clear-members', requireAuth('admin'), (req, res) => {
    // First count existing members
    db.get('SELECT COUNT(*) as count FROM users', (err, row) => {
        if (err) {
            res.status(500).json({ error: 'Failed to count members: ' + err.message });
            return;
        }
        
        const memberCount = row.count;
        
        if (memberCount === 0) {
            res.json({ message: 'No members to delete', deletedCount: 0 });
            return;
        }
        
        // Delete all users
        db.run('DELETE FROM users', function(err) {
            if (err) {
                res.status(500).json({ error: 'Failed to delete members: ' + err.message });
            } else {
                res.json({ 
                    message: `Successfully deleted all members`, 
                    deletedCount: this.changes,
                    previousCount: memberCount
                });
                console.log(`🗑️ Admin cleared ${this.changes} members from database`);
            }
        });
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Sgym Management System running on http://localhost:${PORT}`);
    console.log('Admin credentials - Username: admin, Password: sgym2024');
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('Database connection closed.');
        }
        process.exit(0);
    });
});