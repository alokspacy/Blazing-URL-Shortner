// Temporary In-Memory storage for OTP verification records
const otpStore = new Map();

export const otpDAO = {
  saveOtp({ email, otp, type, pendingPassword = null }) {
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration
    const normalizedEmail = email.toLowerCase();
    
    otpStore.set(normalizedEmail, {
      otp,
      expiresAt,
      type,
      pendingPassword
    });
    
    // Auto-remove after 5 minutes
    setTimeout(() => {
      const record = otpStore.get(normalizedEmail);
      if (record && record.otp === otp) {
        otpStore.delete(normalizedEmail);
      }
    }, 5 * 60 * 1000);
  },

  getOtp(email) {
    const normalizedEmail = email.toLowerCase();
    const record = otpStore.get(normalizedEmail);
    if (!record) return null;

    // Check expiration
    if (new Date() > record.expiresAt) {
      otpStore.delete(normalizedEmail);
      return null;
    }

    return record;
  },

  verifyOtp(email, otp, type) {
    const record = this.getOtp(email);
    if (!record) return { success: false, reason: "OTP expired or not requested" };

    if (record.type !== type) {
      return { success: false, reason: "Invalid verification action type" };
    }

    if (record.otp !== otp) {
      return { success: false, reason: "Invalid OTP code" };
    }

    // Success: copy data, delete record, return payload
    const pendingPassword = record.pendingPassword;
    this.deleteOtp(email);
    
    return {
      success: true,
      pendingPassword
    };
  },

  deleteOtp(email) {
    otpStore.delete(email.toLowerCase());
  }
};
