const nodemailer = require('nodemailer');

// Simple email configuration that works without App Passwords
const createSimpleTransporter = (email, password) => {
    return nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
            user: email,
            pass: password
        },
        tls: {
            rejectUnauthorized: false
        }
    });
};

// Create HTML email template
const createWelcomeEmail = (customerData) => {
    const subscriptionNames = {
        '1-month': 'Basic Plan (1 Month)',
        '3-months': 'Standard Plan (3 Months)',
        '1-year': 'Premium Plan (1 Year)'
    };
    
    const planName = subscriptionNames[customerData.subscription_type] || customerData.subscription_type;
    const endDate = new Date(customerData.subscription_end).toLocaleDateString();
    
    return {
        from: `"Sgym Fitness Center" <saadaljuanydil8@gmail.com>`,
        to: customerData.email,
        subject: '🎉 Welcome to Sgym - Registration Confirmed!',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #1a1a1a; color: white;">
                <div style="background: linear-gradient(135deg, #FFD700, #FFA500); padding: 30px; text-align: center;">
                    <h1 style="color: #1a1a1a; margin: 0; font-size: 2rem;">🏋️ Welcome to Sgym!</h1>
                </div>
                
                <div style="padding: 30px;">
                    <h2 style="color: #FFD700;">🎉 Congratulations ${customerData.name}!</h2>
                    
                    <p>Your registration at Sgym has been completed successfully! We're excited to have you join our fitness family.</p>
                    
                    <div style="background-color: #2d2d2d; border: 2px solid #FFD700; border-radius: 10px; padding: 20px; margin: 20px 0;">
                        <h3 style="color: #FFD700; margin-top: 0;">Your Membership Details</h3>
                        <table style="width: 100%; color: white;">
                            <tr><td><strong>Member ID:</strong></td><td style="color: #FFD700;">#${customerData.id}</td></tr>
                            <tr><td><strong>Name:</strong></td><td style="color: #FFD700;">${customerData.name}</td></tr>
                            <tr><td><strong>Email:</strong></td><td style="color: #FFD700;">${customerData.email}</td></tr>
                            <tr><td><strong>Plan:</strong></td><td style="color: #FFD700;">${planName}</td></tr>
                            <tr><td><strong>Valid Until:</strong></td><td style="color: #FFD700;">${endDate}</td></tr>
                        </table>
                    </div>
                    
                    <div style="background-color: #404040; border-radius: 10px; padding: 20px; margin: 20px 0;">
                        <h3 style="color: #FFD700;">📄 Your Bill</h3>
                        <table style="width: 100%; color: white;">
                            <tr><td>${planName}</td><td style="color: #FFD700; text-align: right;">$${customerData.subscription_price}</td></tr>
                            <tr style="border-top: 2px solid #FFD700; font-weight: bold;">
                                <td>Total Amount:</td>
                                <td style="color: #FFD700; text-align: right; font-size: 1.5rem;">$${customerData.subscription_price}</td>
                            </tr>
                        </table>
                    </div>
                    
                    <p>You can now access your member dashboard to view your subscription status and track your fitness journey!</p>
                    
                    <div style="text-align: center; margin: 30px 0;">
                        <a href="http://localhost:3000/customer-login" 
                           style="background: linear-gradient(45deg, #FFD700, #FFA500); color: #1a1a1a; padding: 12px 30px; 
                                  border-radius: 25px; text-decoration: none; font-weight: 600; display: inline-block;">
                            Access Your Dashboard
                        </a>
                    </div>
                    
                    <p>Welcome to the Sgym family! Let's achieve your fitness goals together! 💪</p>
                </div>
                
                <div style="background-color: #1a1a1a; padding: 20px; text-align: center; color: #cccccc;">
                    <p><strong>Sgym Premium Fitness Center</strong></p>
                    <p>📍 123 Fitness Street, Gym City, GC 12345</p>
                    <p>📞 +1 (555) 123-SGYM | 📧 saadaljuanydil8@gmail.com</p>
                </div>
            </div>
        `
    };
};

// Send welcome email function
async function sendWelcomeEmailSimple(customerData, emailConfig) {
    try {
        const transporter = createSimpleTransporter(emailConfig.user, emailConfig.pass);
        const mailOptions = createWelcomeEmail(customerData);
        
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Welcome email sent successfully:', info.messageId);
        return { success: true, messageId: info.messageId };
        
    } catch (error) {
        console.error('❌ Error sending welcome email:', error);
        return { success: false, error: error.message };
    }
}

module.exports = {
    sendWelcomeEmailSimple,
    createSimpleTransporter
};

