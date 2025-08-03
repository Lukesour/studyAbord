export declare const cases: ({
    id: string;
    userId: string;
    universityId: string;
    majorId: string;
    studentName: string;
    studentBackground: string;
    university: string;
    universityEn: string;
    major: string;
    majorEn: string;
    degree: string;
    country: string;
    gpa: number;
    toefl: number;
    gre: number;
    gmat: null;
    ielts: null;
    workExperience: string;
    internships: string[];
    competitions: string[];
    researchExperience: string[];
    publications: string[];
    result: string;
    year: number;
    applicationSeason: string;
    story: string;
    tips: string;
    timeline: {
        date: string;
        event: string;
    }[];
    advisor: string;
    advisorComment: string;
    tags: string[];
    difficulty: string;
    successRate: string;
    similarCases: string[];
} | {
    id: string;
    userId: string;
    universityId: string;
    majorId: string;
    studentName: string;
    studentBackground: string;
    university: string;
    universityEn: string;
    major: string;
    majorEn: string;
    degree: string;
    country: string;
    gpa: number;
    toefl: number;
    gre: null;
    gmat: number;
    ielts: null;
    workExperience: string;
    internships: string[];
    competitions: string[];
    researchExperience: string[];
    publications: never[];
    result: string;
    year: number;
    applicationSeason: string;
    story: string;
    tips: string;
    timeline: {
        date: string;
        event: string;
    }[];
    advisor: string;
    advisorComment: string;
    tags: string[];
    difficulty: string;
    successRate: string;
    similarCases: string[];
} | {
    id: string;
    userId: string;
    universityId: string;
    majorId: string;
    studentName: string;
    studentBackground: string;
    university: string;
    universityEn: string;
    major: string;
    majorEn: string;
    degree: string;
    country: string;
    gpa: number;
    toefl: null;
    gre: null;
    gmat: null;
    ielts: number;
    workExperience: string;
    internships: string[];
    competitions: string[];
    researchExperience: string[];
    publications: never[];
    result: string;
    year: number;
    applicationSeason: string;
    story: string;
    tips: string;
    timeline: {
        date: string;
        event: string;
    }[];
    advisor: string;
    advisorComment: string;
    tags: string[];
    difficulty: string;
    successRate: string;
    similarCases: string[];
} | {
    id: string;
    userId: string;
    universityId: string;
    majorId: string;
    studentName: string;
    studentBackground: string;
    university: string;
    universityEn: string;
    major: string;
    majorEn: string;
    degree: string;
    country: string;
    gpa: number;
    toefl: null;
    gre: null;
    gmat: number;
    ielts: number;
    workExperience: string;
    internships: never[];
    competitions: never[];
    researchExperience: never[];
    publications: never[];
    result: string;
    year: number;
    applicationSeason: string;
    story: string;
    tips: string;
    timeline: {
        date: string;
        event: string;
    }[];
    advisor: string;
    advisorComment: string;
    tags: string[];
    difficulty: string;
    successRate: string;
    similarCases: string[];
})[];
export declare const caseStats: {
    totalCases: number;
    successRate: {
        overall: number;
        byDegree: {
            bachelor: number;
            master: number;
            phd: number;
            mba: number;
        };
        byCountry: {
            美国: number;
            英国: number;
            新加坡: number;
            加拿大: number;
            澳大利亚: number;
        };
        byBackground: {
            '985\u9662\u6821': number;
            '211\u9662\u6821': number;
            双非院校: number;
        };
    };
    popularMajors: {
        name: string;
        count: number;
    }[];
    popularUniversities: {
        name: string;
        count: number;
    }[];
};
export declare const caseFilters: {
    results: {
        value: string;
        label: string;
    }[];
    years: {
        value: string;
        label: string;
    }[];
    degrees: {
        value: string;
        label: string;
    }[];
    countries: {
        value: string;
        label: string;
    }[];
    backgrounds: {
        value: string;
        label: string;
    }[];
    difficulties: {
        value: string;
        label: string;
    }[];
};
//# sourceMappingURL=cases.d.ts.map