"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const router = express_1.default.Router();
// Mock user data (in production, this would be in a database)
const users = [];
// Generate JWT token
const generateToken = (userId) => {
    const secret = process.env.JWT_SECRET || 'fallback-secret';
    const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
    return jsonwebtoken_1.default.sign({ userId }, secret, { expiresIn });
};
// Send SMS verification code (mock implementation)
router.post('/send-sms', async (req, res) => {
    try {
        const { phone } = req.body;
        if (!phone || !/^1[3-9]\d{9}$/.test(phone)) {
            return res.status(400).json({
                success: false,
                message: '请输入正确的手机号码'
            });
        }
        // Mock SMS sending - in production, integrate with SMS service
        const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
        // Store verification code temporarily (in production, use Redis or database)
        // For demo purposes, we'll just log it
        console.log(`Verification code for ${phone}: ${verificationCode}`);
        res.json({
            success: true,
            message: '验证码已发送',
            // In production, don't return the code
            code: verificationCode
        });
    }
    catch (error) {
        console.error('Send SMS error:', error);
        res.status(500).json({
            success: false,
            message: '发送验证码失败'
        });
    }
});
// Login with SMS verification code
router.post('/login-sms', async (req, res) => {
    try {
        const { phone, code } = req.body;
        if (!phone || !code) {
            return res.status(400).json({
                success: false,
                message: '请填写完整信息'
            });
        }
        // Mock verification - in production, verify against stored code
        if (code !== '123456') {
            return res.status(400).json({
                success: false,
                message: '验证码错误'
            });
        }
        // Find or create user
        let user = users.find(u => u.phone === phone);
        if (!user) {
            user = {
                id: Date.now().toString(),
                phone,
                createdAt: new Date()
            };
            users.push(user);
        }
        const token = generateToken(user.id);
        res.json({
            success: true,
            message: '登录成功',
            data: {
                user: {
                    id: user.id,
                    phone: user.phone
                },
                token
            }
        });
    }
    catch (error) {
        console.error('SMS login error:', error);
        res.status(500).json({
            success: false,
            message: '登录失败'
        });
    }
});
// Login with password
router.post('/login-password', async (req, res) => {
    try {
        const { phone, password } = req.body;
        if (!phone || !password) {
            return res.status(400).json({
                success: false,
                message: '请填写完整信息'
            });
        }
        // Find user
        const user = users.find(u => u.phone === phone);
        if (!user || !user.password) {
            return res.status(400).json({
                success: false,
                message: '用户不存在或未设置密码'
            });
        }
        // Verify password
        const isValidPassword = await bcryptjs_1.default.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(400).json({
                success: false,
                message: '密码错误'
            });
        }
        const token = generateToken(user.id);
        res.json({
            success: true,
            message: '登录成功',
            data: {
                user: {
                    id: user.id,
                    phone: user.phone
                },
                token
            }
        });
    }
    catch (error) {
        console.error('Password login error:', error);
        res.status(500).json({
            success: false,
            message: '登录失败'
        });
    }
});
// Register
router.post('/register', async (req, res) => {
    try {
        const { phone, password, code } = req.body;
        if (!phone || !password || !code) {
            return res.status(400).json({
                success: false,
                message: '请填写完整信息'
            });
        }
        // Mock verification
        if (code !== '123456') {
            return res.status(400).json({
                success: false,
                message: '验证码错误'
            });
        }
        // Check if user exists
        const existingUser = users.find(u => u.phone === phone);
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: '用户已存在'
            });
        }
        // Hash password
        const hashedPassword = await bcryptjs_1.default.hash(password, 12);
        // Create user
        const user = {
            id: Date.now().toString(),
            phone,
            password: hashedPassword,
            createdAt: new Date()
        };
        users.push(user);
        const token = generateToken(user.id);
        res.status(201).json({
            success: true,
            message: '注册成功',
            data: {
                user: {
                    id: user.id,
                    phone: user.phone
                },
                token
            }
        });
    }
    catch (error) {
        console.error('Register error:', error);
        res.status(500).json({
            success: false,
            message: '注册失败'
        });
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map