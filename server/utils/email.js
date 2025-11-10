export const sendResetEmail = async (email, token) => {
    // TODO: integrate SES / SendGrid / MailGun.
    // For now, just log the reset URL
    const url = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password?token=${token}`;
    console.log(`Password reset for ${email}: ${url}`);
    return true;
};
