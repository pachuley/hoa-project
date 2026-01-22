import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendPasswordCreationEmail = async (email: string, name: string, frontendUrl: string) => {
  const resetLink = `${frontendUrl}/neighbor/set-password?email=${encodeURIComponent(email)}`;

  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'noreply@hoa-platform.com',
    to: email,
    subject: 'Create Your HOA Platform Password',
    html: `
      <h2>Welcome to HOA Platform</h2>
      <p>Hello ${name},</p>
      <p>You have been registered as a neighbor in your HOA. Please create your password by clicking the link below:</p>
      <p><a href="${resetLink}">Create Password</a></p>
      <p>If the link doesn't work, copy and paste this URL into your browser:</p>
      <p>${resetLink}</p>
      <p>This link will expire in 7 days.</p>
    `,
  });
};

export const sendBillNotificationEmail = async (email: string, name: string, billTitle: string, amount: number, dueDate: Date) => {
  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'noreply@hoa-platform.com',
    to: email,
    subject: `New Bill: ${billTitle}`,
    html: `
      <h2>New Bill Notification</h2>
      <p>Hello ${name},</p>
      <p>A new bill has been issued for your neighborhood:</p>
      <ul>
        <li><strong>Title:</strong> ${billTitle}</li>
        <li><strong>Amount:</strong> $${amount.toFixed(2)}</li>
        <li><strong>Due Date:</strong> ${dueDate.toLocaleDateString()}</li>
      </ul>
      <p>Please log in to your neighbor portal to view details and upload payment evidence.</p>
    `,
  });
};
