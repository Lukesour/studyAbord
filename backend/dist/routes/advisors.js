"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const router = express_1.default.Router();
// Mock advisor data
const advisors = [
    {
        id: '1',
        name: '张老师',
        avatar: '/api/placeholder/100/100',
        title: '资深留学顾问',
        experience: 8,
        specialties: ['美国留学', '计算机科学', '商科'],
        education: ['哈佛大学MBA', '清华大学学士'],
        successCases: 200,
        rating: 4.9,
        introduction: '专注美国名校申请8年，成功帮助200+学生获得理想offer。擅长计算机科学和商科申请，对美国TOP30院校申请要求了如指掌。',
        achievements: ['连续3年最佳顾问奖', '美国名校申请专家认证', '学生满意度98%'],
        languages: ['中文', '英文'],
        consultationFee: 500
    },
    {
        id: '2',
        name: '李老师',
        avatar: '/api/placeholder/100/100',
        title: '英国留学专家',
        experience: 6,
        specialties: ['英国留学', '金融', '工程'],
        education: ['牛津大学硕士', '北京大学学士'],
        successCases: 150,
        rating: 4.8,
        introduction: '英国留学专家，熟悉英国教育体系和申请流程。在金融和工程专业申请方面有丰富经验，成功率高达95%。',
        achievements: ['英国G5院校申请专家', '金融专业申请导师', '工程类专业顾问认证'],
        languages: ['中文', '英文'],
        consultationFee: 450
    },
    {
        id: '3',
        name: '王老师',
        avatar: '/api/placeholder/100/100',
        title: '加拿大留学顾问',
        experience: 5,
        specialties: ['加拿大留学', '医学', '生物科学'],
        education: ['多伦多大学博士', '复旦大学硕士'],
        successCases: 120,
        rating: 4.7,
        introduction: '加拿大留学专家，特别擅长医学和生物科学专业申请。深度了解加拿大移民政策，为学生提供留学+移民一站式服务。',
        achievements: ['加拿大医学院申请专家', '移民规划师认证', '生物科学申请导师'],
        languages: ['中文', '英文', '法文'],
        consultationFee: 400
    },
    {
        id: '4',
        name: '陈老师',
        avatar: '/api/placeholder/100/100',
        title: '澳洲留学顾问',
        experience: 7,
        specialties: ['澳洲留学', '商科', '教育学'],
        education: ['墨尔本大学硕士', '华东师范大学学士'],
        successCases: 180,
        rating: 4.8,
        introduction: '澳洲八大名校申请专家，在商科和教育学申请方面经验丰富。熟悉澳洲签证政策，签证通过率100%。',
        achievements: ['澳洲八大申请专家', '商科申请金牌顾问', '教育学专业导师'],
        languages: ['中文', '英文'],
        consultationFee: 380
    },
    {
        id: '5',
        name: '刘老师',
        avatar: '/api/placeholder/100/100',
        title: '欧洲留学专家',
        experience: 4,
        specialties: ['欧洲留学', '艺术设计', '人文社科'],
        education: ['巴黎高等师范学院硕士', '中央美术学院学士'],
        successCases: 90,
        rating: 4.6,
        introduction: '欧洲留学专家，专注艺术设计和人文社科专业申请。熟悉法国、德国、意大利等国教育体系，为艺术生提供专业指导。',
        achievements: ['欧洲艺术院校申请专家', '人文社科申请导师', '多语言服务认证'],
        languages: ['中文', '英文', '法文', '德文'],
        consultationFee: 420
    },
    {
        id: '6',
        name: '赵老师',
        avatar: '/api/placeholder/100/100',
        title: '商科申请专家',
        experience: 9,
        specialties: ['MBA申请', '金融', '会计'],
        education: ['沃顿商学院MBA', '上海财经大学学士'],
        successCases: 250,
        rating: 4.9,
        introduction: '顶级商学院申请专家，拥有9年MBA申请经验。成功帮助学生获得哈佛、沃顿、斯坦福等顶级商学院录取。',
        achievements: ['TOP10商学院申请专家', 'MBA申请金牌顾问', 'GMAT高分导师'],
        languages: ['中文', '英文'],
        consultationFee: 600
    },
    {
        id: '7',
        name: '孙老师',
        avatar: '/api/placeholder/100/100',
        title: '理工科申请顾问',
        experience: 6,
        specialties: ['理工科', '人工智能', '数据科学'],
        education: ['MIT博士', '清华大学学士'],
        successCases: 160,
        rating: 4.8,
        introduction: 'MIT博士，理工科申请专家。在人工智能、数据科学等前沿领域有深入研究，帮助学生申请顶级理工院校。',
        achievements: ['理工科申请专家', 'AI专业申请导师', '数据科学领域专家'],
        languages: ['中文', '英文'],
        consultationFee: 550
    },
    {
        id: '8',
        name: '周老师',
        avatar: '/api/placeholder/100/100',
        title: '文书写作专家',
        experience: 5,
        specialties: ['文书写作', '个人陈述', '推荐信'],
        education: ['哥伦比亚大学新闻学硕士', '北京外国语大学学士'],
        successCases: 300,
        rating: 4.7,
        introduction: '文书写作专家，擅长个人陈述、推荐信等申请文书的撰写和修改。帮助学生打造独特的申请故事，提升录取几率。',
        achievements: ['文书写作金牌导师', '个人陈述专家', '申请故事策划师'],
        languages: ['中文', '英文'],
        consultationFee: 350
    }
];
// Get all advisors
router.get('/', (req, res) => {
    try {
        const { page = 1, limit = 10, specialty = '' } = req.query;
        let filteredAdvisors = advisors;
        if (specialty) {
            filteredAdvisors = filteredAdvisors.filter(advisor => advisor.specialties.some(s => s.includes(specialty.toString())));
        }
        const pageNum = parseInt(page.toString());
        const limitNum = parseInt(limit.toString());
        const startIndex = (pageNum - 1) * limitNum;
        const endIndex = startIndex + limitNum;
        const paginatedAdvisors = filteredAdvisors.slice(startIndex, endIndex);
        const totalPages = Math.ceil(filteredAdvisors.length / limitNum);
        res.json({
            success: true,
            data: paginatedAdvisors,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total: filteredAdvisors.length,
                totalPages
            }
        });
    }
    catch (error) {
        console.error('Get advisors error:', error);
        res.status(500).json({
            success: false,
            message: '获取顾问信息失败'
        });
    }
});
exports.default = router;
//# sourceMappingURL=advisors.js.map