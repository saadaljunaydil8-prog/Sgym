const nodemailer = require('nodemailer');

// Email configuration
const EMAIL_CONFIG = {
    // Gmail configuration (you'll need to update these)
    service: 'gmail',
    auth: {
        user: 'saadaljunaydil8@gmail.com', // Your gym's email  
        pass: 'saad4358'                   // Your Gmail password
    }
};

// Create transporter with specific Gmail configuration
const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
        user: EMAIL_CONFIG.auth.user,
        pass: EMAIL_CONFIG.auth.pass
    },
    tls: {
        rejectUnauthorized: false
    }
});

// Email templates
const emailTemplates = {
    welcome: (customerData) => {
        const subscriptionNames = {
            '1-month': 'Basic Plan (1 Month)',
            '3-months': 'Standard Plan (3 Months)',
            '1-year': 'Premium Plan (1 Year)'
        };
        
        const planName = subscriptionNames[customerData.subscription_type] || customerData.subscription_type;
        const endDate = new Date(customerData.subscription_end).toLocaleDateString();
        
        return {
            subject: '🎉 Welcome to Sgym - Registration Confirmed!',
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <style>
                        body { font-family: 'Arial', sans-serif; margin: 0; padding: 0; background-color: #1a1a1a; }
                        .container { max-width: 600px; margin: 0 auto; background-color: #2d2d2d; }
                        .header { background: linear-gradient(135deg, #FFD700, #FFA500); padding: 30px; text-align: center; }
                        .header h1 { color: #1a1a1a; margin: 0; font-size: 2rem; }
                        .header .logo { font-size: 3rem; margin-bottom: 10px; }
                        .content { padding: 30px; color: #ffffff; }
                        .welcome-message { font-size: 1.2rem; margin-bottom: 20px; color: #FFD700; }
                        .details-box { background-color: #1a1a1a; border: 2px solid #FFD700; border-radius: 10px; padding: 20px; margin: 20px 0; }
                        .detail-row { display: flex; justify-content: space-between; margin: 10px 0; padding: 5px 0; border-bottom: 1px solid #404040; }
                        .detail-label { color: #cccccc; font-weight: 500; }
                        .detail-value { color: #FFD700; font-weight: 600; }
                        .bill-section { background-color: #404040; border-radius: 10px; padding: 20px; margin: 20px 0; }
                        .bill-title { color: #FFD700; font-size: 1.3rem; font-weight: 600; margin-bottom: 15px; }
                        .total-amount { font-size: 2rem; color: #FFD700; font-weight: 700; text-align: center; margin: 20px 0; }
                        .footer { background-color: #1a1a1a; padding: 20px; text-align: center; color: #cccccc; }
                        .cta-button { background: linear-gradient(45deg, #FFD700, #FFA500); color: #1a1a1a; padding: 12px 30px; border-radius: 25px; text-decoration: none; font-weight: 600; display: inline-block; margin: 20px 0; }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <div class="logo">🏋️</div>
                            <h1>Welcome to Sgym!</h1>
                        </div>
                        
                        <div class="content">
                            <div class="welcome-message">
                                🎉 Congratulations ${customerData.name}!
                            </div>
                            
                            <p>Your registration at Sgym has been completed successfully! We're excited to have you join our fitness family.</p>
                            
                            <div class="details-box">
                                <h3 style="color: #FFD700; margin-top: 0;">Your Membership Details</h3>
                                <div class="detail-row">
                                    <span class="detail-label">Member ID:</span>
                                    <span class="detail-value">#${customerData.id}</span>
                                </div>
                                <div class="detail-row">
                                    <span class="detail-label">Name:</span>
                                    <span class="detail-value">${customerData.name}</span>
                                </div>
                                <div class="detail-row">
                                    <span class="detail-label">Email:</span>
                                    <span class="detail-value">${customerData.email}</span>
                                </div>
                                <div class="detail-row">
                                    <span class="detail-label">Subscription Plan:</span>
                                    <span class="detail-value">${planName}</span>
                                </div>
                                <div class="detail-row">
                                    <span class="detail-label">Valid Until:</span>
                                    <span class="detail-value">${endDate}</span>
                                </div>
                            </div>
                            
                            <div class="bill-section">
                                <div class="bill-title">📄 Your Bill</div>
                                <div class="detail-row">
                                    <span class="detail-label">${planName}</span>
                                    <span class="detail-value">$${customerData.subscription_price}</span>
                                </div>
                                <div class="detail-row" style="border-bottom: 2px solid #FFD700; font-weight: 600;">
                                    <span class="detail-label">Total Amount:</span>
                                    <span class="detail-value">$${customerData.subscription_price}</span>
                                </div>
                                <div class="total-amount">$${customerData.subscription_price}</div>
                            </div>
                            
                            <p>You can now access your member dashboard to:</p>
                            <ul style="color: #cccccc;">
                                <li>View your subscription status</li>
                                <li>Check days remaining</li>
                                <li>Upgrade your plan anytime</li>
                                <li>Track your fitness journey</li>
                            </ul>
                            
                            <div style="text-align: center;">
                                <a href="http://localhost:3000/customer-login" class="cta-button">
                                    Access Your Dashboard
                                </a>
                            </div>
                            
                            <p style="margin-top: 30px;">Welcome to the Sgym family! Let's achieve your fitness goals together! 💪</p>
                        </div>
                        
                        <div class="footer">
                            <p><strong>Sgym Premium Fitness Center</strong></p>
                            <p>📍 123 Fitness Street, Gym City, GC 12345</p>
                            <p>📞 +1 (555) 123-SGYM | 📧 saadaljunaydil8@gmail.com</p>
                            <p style="font-size: 0.8rem; margin-top: 20px;">
                                This email was sent because you registered at Sgym. 
                                If you have any questions, please contact our support team.
                            </p>
                        </div>
                    </div>
                </body>
                </html>
            `
        };
    }
};

// Send welcome email
async function sendWelcomeEmail(customerData) {
    try {
        const emailContent = emailTemplates.welcome(customerData);
        
        const mailOptions = {
            from: `"Sgym Fitness Center" <saadaljunaydil8@gmail.com>`,
            to: customerData.email,
            subject: emailContent.subject,
            html: emailContent.html
        };
        
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Welcome email sent successfully:', info.messageId);
        return { success: true, messageId: info.messageId };
        
    } catch (error) {
        console.error('❌ Error sending welcome email:', error);
        return { success: false, error: error.message };
    }
}

// Test email configuration
async function testEmailConfig() {
    try {
        await transporter.verify();
        console.log('✅ Email server is ready');
        return true;
    } catch (error) {
        console.error('❌ Email server error:', error.message);
        return false;
    }
}

module.exports = {
    sendWelcomeEmail,
    testEmailConfig,
    EMAIL_CONFIG
};
