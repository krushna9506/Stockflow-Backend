const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const { User, Otp } = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-stockflow-key';

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD ? process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, '') : ''
  }
});

async function sendEmail(to, subject, text) {
  console.log(`\n================= EMAIL DISPATCH =================`);
  console.log(`To: ${to}`);
  console.log(`Subject: ${subject}`);
  console.log(`Body:\n${text}`);
  console.log(`==================================================\n`);
  
  try {
    const info = await transporter.sendMail({
      from: `"StockFlow" <${process.env.GMAIL_USER}>`,
      to: to,
      subject: subject,
      text: text
    });
    console.log(`Successfully sent email to ${to} (MessageId: ${info.messageId})`);
    return true;
  } catch (error) {
    console.error(`Failed to send email to ${to}:`, error);
    return false;
  }
}

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// 1. REGISTER
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ detail: 'Missing fields' });
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ detail: 'Email already registered' });
  }

  const otp = generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  
  await Otp.deleteMany({ email, type: 'registration' });
  
  await Otp.create({
    email,
    otp,
    type: 'registration',
    expiresAt,
    pendingData: { name, email, password }
  });

  const sent = await sendEmail(email, 'Verify your StockFlow Account', `Your registration OTP code is: ${otp}\nThis code expires in 10 minutes.`);
  if (!sent) {
    console.warn(`[AUTH] Warning: sendEmail returned false for ${email}`);
  }
  res.json({ detail: 'OTP sent to email', status: 'pending_verification' });
});

// 2. VERIFY EMAIL
router.post('/verify-email', async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).json({ detail: 'Missing fields' });
  }

  const otpRecord = await Otp.findOne({ email, otp, type: 'registration' });
  
  if (!otpRecord) {
    return res.status(400).json({ detail: 'Invalid OTP' });
  }
  if (Date.now() > otpRecord.expiresAt) {
    return res.status(400).json({ detail: 'OTP has expired' });
  }

  const { name, password } = otpRecord.pendingData;
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const newUser = await User.create({
    name,
    email,
    password: hashedPassword
  });

  await Otp.deleteOne({ _id: otpRecord._id });

  const access_token = jwt.sign({ sub: newUser._id }, JWT_SECRET, { expiresIn: '1h' });
  const refresh_token = jwt.sign({ sub: newUser._id }, JWT_SECRET, { expiresIn: '7d' });

  res.json({
    id: newUser._id,
    name: newUser.name,
    email: newUser.email,
    access_token,
    refresh_token,
    user_id: newUser._id,
    token_type: 'bearer'
  });
});

// 3. LOGIN
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ detail: 'Missing fields' });
  }

  const user = await User.findOne({ email });
  
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ detail: 'Invalid credentials' });
  }

  const access_token = jwt.sign({ sub: user._id }, JWT_SECRET, { expiresIn: '1h' });
  const refresh_token = jwt.sign({ sub: user._id }, JWT_SECRET, { expiresIn: '7d' });

  res.json({
    access_token,
    refresh_token,
    user_id: user._id,
    token_type: 'bearer'
  });
});

// 4. FORGOT PASSWORD
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ detail: 'Email is required' });
  }

  const existingUser = await User.findOne({ email });
  if (!existingUser) {
    return res.json({ detail: 'If that email exists, an OTP was sent.' });
  }

  const otp = generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  
  await Otp.deleteMany({ email, type: 'reset' });
  await Otp.create({ email, otp, type: 'reset', expiresAt });

  await sendEmail(email, 'StockFlow Password Reset', `Your password reset OTP code is: ${otp}\nThis code expires in 10 minutes.`);
  res.json({ detail: 'If that email exists, an OTP was sent.' });
});

// 5. RESET PASSWORD
router.post('/reset-password', async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    return res.status(400).json({ detail: 'Missing fields' });
  }

  const otpRecord = await Otp.findOne({ email, otp, type: 'reset' });
  
  if (!otpRecord) {
    return res.status(400).json({ detail: 'Invalid OTP' });
  }
  if (Date.now() > otpRecord.expiresAt) {
    return res.status(400).json({ detail: 'OTP has expired' });
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ detail: 'User not found' });
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();
  
  await Otp.deleteOne({ _id: otpRecord._id });

  res.json({ detail: 'Password successfully reset' });
});

module.exports = router;
