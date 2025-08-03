"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const router = express_1.default.Router();
// Mock article data
const articles = [
    {
        id: '1',
        title: '2024年美国研究生申请趋势分析',
        abstract: '深度分析2024年美国研究生申请的最新趋势和变化，包括录取率、热门专业、申请要求等方面的详细解读。',
        content: '2024年美国研究生申请呈现出新的趋势和特点。首先，整体录取率有所下降，竞争更加激烈。其次，STEM专业依然是热门选择，特别是人工智能、数据科学等新兴领域。第三，标准化考试政策有所调整，部分学校开始接受更多样化的评估方式...',
        author: '指南者留学',
        category: 'analysis',
        tags: ['美国留学', '研究生申请', '趋势分析'],
        readCount: 1520,
        publishedAt: new Date('2024-01-15'),
        coverImage: '/api/placeholder/400/200'
    },
    {
        id: '2',
        title: '如何准备一份出色的个人陈述',
        abstract: '个人陈述是申请材料中的重要组成部分，本文将详细介绍如何撰写一份打动招生官的个人陈述。',
        content: '个人陈述（Personal Statement）是展示申请者个性、经历和目标的重要文书。一份出色的个人陈述应该具备以下特点：1. 明确的主题和结构；2. 具体的例子和经历；3. 与申请专业的相关性；4. 个人特色和独特性...',
        author: '张老师',
        category: 'guide',
        tags: ['个人陈述', '申请材料', '写作技巧'],
        readCount: 980,
        publishedAt: new Date('2024-01-10'),
        coverImage: '/api/placeholder/400/200'
    },
    {
        id: '3',
        title: '英国留学签证申请全攻略',
        abstract: '详细解读英国学生签证申请流程、所需材料、注意事项，帮助学生顺利获得签证。',
        content: '英国学生签证（Student Visa）是留学英国的必要条件。申请流程包括：1. 获得CAS（Confirmation of Acceptance for Studies）；2. 准备申请材料；3. 在线填写申请表；4. 预约签证中心；5. 提交生物识别信息...',
        author: '李顾问',
        category: 'visa',
        tags: ['英国留学', '签证申请', '申请攻略'],
        readCount: 1200,
        publishedAt: new Date('2024-01-12'),
        coverImage: '/api/placeholder/400/200'
    },
    {
        id: '4',
        title: 'GRE备考经验分享：从280到330的逆袭之路',
        abstract: '一位学长分享从GRE 280分到330分的备考经验，包括学习方法、时间安排、心态调整等。',
        content: '我的GRE备考之路可以说是一波三折。第一次考试只有280分，经过半年的努力，最终考到了330分。在这个过程中，我总结了以下几点经验：1. 制定详细的学习计划；2. 重视词汇积累；3. 大量练习真题；4. 保持良好心态...',
        author: '王同学',
        category: 'experience',
        tags: ['GRE考试', '备考经验', '考试技巧'],
        readCount: 2100,
        publishedAt: new Date('2024-01-08'),
        coverImage: '/api/placeholder/400/200'
    },
    {
        id: '5',
        title: '加拿大硕士申请时间规划指南',
        abstract: '详细介绍加拿大硕士申请的时间节点、准备事项，帮助学生合理规划申请时间。',
        content: '加拿大硕士申请需要提前1-2年开始准备。以下是详细的时间规划：大三上学期（申请前2年）：确定专业方向，开始准备语言考试；大三下学期：参加语言考试，准备申请材料；大四上学期：提交申请，准备面试；大四下学期：等待录取结果...',
        author: '陈老师',
        category: 'guide',
        tags: ['加拿大留学', '硕士申请', '时间规划'],
        readCount: 890,
        publishedAt: new Date('2024-01-05'),
        coverImage: '/api/placeholder/400/200'
    },
    {
        id: '6',
        title: '澳洲八大名校申请要求对比分析',
        abstract: '全面对比澳洲八大名校的申请要求、专业特色、录取难度，为申请者提供参考。',
        content: '澳洲八大名校（Group of Eight）是澳洲最顶尖的八所大学。本文将详细对比这八所大学的申请要求：1. 墨尔本大学：GPA要求3.0+，雅思6.5+；2. 悉尼大学：GPA要求3.2+，雅思6.5+；3. 澳洲国立大学：GPA要求3.5+，雅思6.5+...',
        author: '刘顾问',
        category: 'analysis',
        tags: ['澳洲留学', '八大名校', '申请要求'],
        readCount: 1350,
        publishedAt: new Date('2024-01-03'),
        coverImage: '/api/placeholder/400/200'
    },
    {
        id: '7',
        title: '留学文书写作常见误区及避免方法',
        abstract: '总结留学文书写作中的常见误区，提供实用的写作建议和技巧。',
        content: '留学文书写作中常见的误区包括：1. 过度夸大个人经历；2. 缺乏具体例子支撑；3. 模板化严重，缺乏个性；4. 语言表达不够地道；5. 结构混乱，逻辑不清。为了避免这些误区，建议申请者：真实展现自己，用具体事例说话，突出个人特色...',
        author: '赵老师',
        category: 'guide',
        tags: ['文书写作', '申请技巧', '写作误区'],
        readCount: 1680,
        publishedAt: new Date('2024-01-01'),
        coverImage: '/api/placeholder/400/200'
    },
    {
        id: '8',
        title: '疫情后留学趋势：哪些专业更受欢迎？',
        abstract: '分析疫情对留学市场的影响，探讨哪些专业在后疫情时代更受学生青睐。',
        content: '疫情对全球留学市场产生了深远影响，也改变了学生的专业选择偏好。根据最新数据显示，以下专业在后疫情时代更受欢迎：1. 公共卫生相关专业；2. 数字技术和人工智能；3. 生物医学工程；4. 环境科学；5. 心理健康相关专业...',
        author: '孙研究员',
        category: 'analysis',
        tags: ['疫情影响', '专业选择', '留学趋势'],
        readCount: 1450,
        publishedAt: new Date('2023-12-28'),
        coverImage: '/api/placeholder/400/200'
    },
    {
        id: '9',
        title: '托福口语高分技巧分享',
        abstract: '分享托福口语考试的高分技巧，包括发音、流利度、内容组织等方面的建议。',
        content: '托福口语是很多中国学生的薄弱环节。要想在口语部分取得高分，需要注意以下几个方面：1. 发音清晰准确；2. 语速适中，避免过快或过慢；3. 内容组织有逻辑；4. 使用丰富的词汇和句型；5. 保持自信，避免紧张...',
        author: '马老师',
        category: 'experience',
        tags: ['托福考试', '口语技巧', '考试经验'],
        readCount: 1890,
        publishedAt: new Date('2023-12-25'),
        coverImage: '/api/placeholder/400/200'
    },
    {
        id: '10',
        title: '欧洲留学性价比分析：哪些国家值得考虑？',
        abstract: '从学费、生活成本、教育质量等角度分析欧洲各国留学的性价比。',
        content: '欧洲留学以其高质量的教育和相对较低的成本吸引着众多学生。本文将从多个维度分析欧洲主要留学国家的性价比：1. 德国：公立大学免学费，生活成本适中；2. 法国：学费较低，文化底蕴深厚；3. 荷兰：英语授课项目多，就业前景好...',
        author: '欧洲留学专家',
        category: 'analysis',
        tags: ['欧洲留学', '性价比', '留学成本'],
        readCount: 1120,
        publishedAt: new Date('2023-12-22'),
        coverImage: '/api/placeholder/400/200'
    }
];
// Get all articles
router.get('/', (req, res) => {
    try {
        const { page = 1, limit = 10, category = '', search = '', tag = '' } = req.query;
        let filteredArticles = articles;
        if (search) {
            const searchTerm = search.toString().toLowerCase();
            filteredArticles = filteredArticles.filter(article => article.title.toLowerCase().includes(searchTerm) ||
                article.abstract.toLowerCase().includes(searchTerm));
        }
        if (category && category !== 'all') {
            filteredArticles = filteredArticles.filter(article => article.category === category);
        }
        if (tag) {
            filteredArticles = filteredArticles.filter(article => article.tags.includes(tag.toString()));
        }
        const pageNum = parseInt(page.toString());
        const limitNum = parseInt(limit.toString());
        const startIndex = (pageNum - 1) * limitNum;
        const endIndex = startIndex + limitNum;
        const paginatedArticles = filteredArticles.slice(startIndex, endIndex);
        const totalPages = Math.ceil(filteredArticles.length / limitNum);
        res.json({
            success: true,
            data: paginatedArticles,
            pagination: {
                page: pageNum,
                limit: limitNum,
                total: filteredArticles.length,
                totalPages
            }
        });
    }
    catch (error) {
        console.error('Get articles error:', error);
        res.status(500).json({
            success: false,
            message: '获取文章信息失败'
        });
    }
});
// Get article by ID
router.get('/:id', (req, res) => {
    try {
        const { id } = req.params;
        const article = articles.find(a => a.id === id);
        if (!article) {
            return res.status(404).json({
                success: false,
                message: '文章不存在'
            });
        }
        // Increment read count
        article.readCount += 1;
        res.json({
            success: true,
            data: article
        });
    }
    catch (error) {
        console.error('Get article error:', error);
        res.status(500).json({
            success: false,
            message: '获取文章信息失败'
        });
    }
});
exports.default = router;
//# sourceMappingURL=articles.js.map