export const welcomeTemplate = (name) => `
  <div style="font-family: Arial, sans-serif; background-color: #f8f9ff; padding: 20px;">
    <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 10px; padding: 20px; box-shadow: 0 4px 8px rgba(0,0,0,0.05);">
      <h2 style="color: #4b49ac;">Welcome to SwasthyaSathi, ${name}!</h2>
      <p style="font-size: 16px; color: #333;">We’re thrilled to have you join our community. Your account has been successfully created.</p>
      <p style="font-size: 16px; color: #333;">You can now log in and explore all the features we’ve built for you.</p>
      <a href="${process.env.FRONTEND_URL}/login" 
         style="display: inline-block; background-color: #4b49ac; color: white; padding: 10px 20px; border-radius: 5px; text-decoration: none; margin-top: 10px;">
         Login to your account
      </a>
      <p style="margin-top: 20px; font-size: 14px; color: #555;">– The SwasthyaSathi Team</p>
    </div>
  </div>
`;
export const resetPasswordHtml = (name, resetLink) => `
  <div style="font-family: Arial, sans-serif; background-color: #f8f9ff; padding: 20px;">
    <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 10px; padding: 20px; box-shadow: 0 4px 8px rgba(0,0,0,0.05);">
      <h2 style="color: #4b49ac;">Password Reset Request</h2>
      <p style="font-size: 16px; color: #333;">Hi ${name},</p>
      <p style="font-size: 16px; color: #333;">
        We received a request to reset your password. Click the button below to set a new password.
      </p>
      <a href="${resetLink}"
         style="display: inline-block; background-color: #4b49ac; color: white; padding: 10px 20px; border-radius: 5px; text-decoration: none; margin-top: 10px;">
         Reset Password
      </a>
      <p style="margin-top: 20px; font-size: 14px; color: #555;">
        This link will expire in 1 hour. If you didn’t request this, you can safely ignore this email.
      </p>
      <p style="margin-top: 20px; font-size: 14px; color: #555;">– The SwasthyaSathi Team</p>
    </div>
  </div>
`;
