"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultMajorValidationRules = void 0;
// 默认验证规则
exports.defaultMajorValidationRules = {
    required: ['id', 'name', 'nameEn', 'degree', 'category', 'description'],
    optional: ['universityId', 'duration', 'tuition', 'requirements', 'prerequisites'],
    formats: {
        id: /^[a-zA-Z0-9_-]+$/,
        tuition: /^[\$£€¥]?[\d,]+(\.\d{2})?$/,
        duration: /^\d+(\.\d+)?\s*(年|年制|months?|years?)$/i
    },
    ranges: {
        employmentRate: { min: 0, max: 100 },
        ranking: { min: 1, max: 1000 }
    },
    enums: {
        degree: ['bachelor', 'master', 'phd', 'diploma', 'certificate'],
        category: ['商科', '工程技术', '理科', '社科', '医学', '艺术', '法律', '教育', '其他'],
        language: ['英语', '中文', '法语', '德语', '西班牙语', '日语', '韩语', '其他']
    }
};
//# sourceMappingURL=major.js.map