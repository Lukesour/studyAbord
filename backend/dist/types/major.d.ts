export interface BaseMajor {
    id: string;
    name: string;
    nameEn: string;
    universityId?: string;
    degree: string;
    duration: string;
    tuition: string;
    requirements: string[];
    description: string;
    category: string;
    employmentRate: number;
    averageSalary: string;
    applicationDeadline: string;
    startDate: string;
    language: string;
    prerequisites: string[];
}
export interface ExtendedMajor extends BaseMajor {
    universityName?: string;
    universityNameEn?: string;
    location?: string;
    ranking?: number;
    qsRanking?: number;
    timesRanking?: number;
    usNewsRanking?: number;
    region?: string;
    country?: string;
    projectIntro?: string;
    majorDirection?: string;
    projectCategory?: string;
    admissionTime?: string;
    projectSize?: number;
    averageGPA?: number;
    internationalStudentRatio?: number;
    genderRatio?: string;
    applicationRequirements?: {
        academicRequirements?: string[];
        languageRequirements?: {
            ielts?: {
                total: number;
                listening?: number;
                reading?: number;
                writing?: number;
                speaking?: number;
            };
            toefl?: {
                total: number;
                requirements?: string;
            };
        };
    };
    applicationTimeline?: Array<{
        year: string;
        rounds: Array<{
            round: string;
            openDate?: string;
            deadline: string;
        }>;
    }>;
    coursework?: string[];
    researchAreas?: string[];
    facultyHighlights?: string[];
    careerProspects?: string[];
    internshipOpportunities?: string[];
    alumniNetwork?: string;
    admissionTips?: string[];
    scholarships?: string[];
    campusLife?: string;
    facilities?: string[];
    detailUrl?: string;
    lastUpdated?: string;
    dataSource?: string;
}
export interface MajorFilter {
    search?: string;
    universityId?: string;
    degree?: string;
    category?: string;
    country?: string;
    region?: string;
    tuitionRange?: {
        min?: number;
        max?: number;
    };
    durationRange?: {
        min?: number;
        max?: number;
    };
    employmentRateMin?: number;
    ranking?: {
        type: 'qs' | 'times' | 'usnews';
        min?: number;
        max?: number;
    };
}
export interface MajorPaginationResult {
    data: ExtendedMajor[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    filters?: MajorFilter;
}
export interface MajorStatistics {
    totalMajors: number;
    categoryCounts: {
        [category: string]: number;
    };
    countryCounts: {
        [country: string]: number;
    };
    degreeCounts: {
        [degree: string]: number;
    };
    averageEmploymentRate: number;
    topUniversities: Array<{
        universityId: string;
        universityName: string;
        majorCount: number;
    }>;
}
export interface MajorComparison {
    majors: ExtendedMajor[];
    comparisonFields: string[];
    similarities: string[];
    differences: {
        [field: string]: any[];
    };
}
export interface MajorRecommendation {
    major: ExtendedMajor;
    score: number;
    reasons: string[];
    matchingCriteria: string[];
}
export interface UserPreferences {
    interestedCategories: string[];
    preferredCountries: string[];
    budgetRange?: {
        min: number;
        max: number;
    };
    degreeLevel: string[];
    careerGoals: string[];
    academicBackground: string[];
    languagePreference: string[];
}
export interface MajorApiResponse<T = any> {
    success: boolean;
    data?: T;
    message?: string;
    error?: string;
    timestamp: string;
}
export interface MajorDetailPageData {
    major: ExtendedMajor;
    relatedMajors: ExtendedMajor[];
    universityInfo?: any;
    applicationTimeline?: Array<{
        date: string;
        event: string;
        description: string;
    }>;
    admissionStatistics?: {
        acceptanceRate: number;
        averageGPA: number;
        averageTestScores: {
            [test: string]: number;
        };
        internationalStudentRatio: number;
    };
}
export interface MajorDataImport {
    majors: ExtendedMajor[];
    metadata: {
        source: string;
        importDate: string;
        totalRecords: number;
        successfulImports: number;
        failedImports: number;
        errors?: string[];
    };
}
export interface MajorValidationRules {
    required: string[];
    optional: string[];
    formats: {
        [field: string]: RegExp;
    };
    ranges: {
        [field: string]: {
            min?: number;
            max?: number;
        };
    };
    enums: {
        [field: string]: string[];
    };
}
export declare const defaultMajorValidationRules: MajorValidationRules;
export interface MajorDataProcessor {
    validate(major: Partial<ExtendedMajor>): {
        isValid: boolean;
        errors: string[];
    };
    normalize(major: Partial<ExtendedMajor>): ExtendedMajor;
    merge(existing: ExtendedMajor, updates: Partial<ExtendedMajor>): ExtendedMajor;
    compare(major1: ExtendedMajor, major2: ExtendedMajor): MajorComparison;
    recommend(preferences: UserPreferences, majors: ExtendedMajor[]): MajorRecommendation[];
}
export interface MajorSearchEngine {
    search(query: string, filters?: MajorFilter): Promise<ExtendedMajor[]>;
    suggest(partial: string): Promise<string[]>;
    index(majors: ExtendedMajor[]): Promise<void>;
    reindex(): Promise<void>;
}
export interface MajorDataSync {
    sync(source: string): Promise<MajorDataImport>;
    schedule(cronExpression: string, source: string): void;
    getLastSyncStatus(): Promise<{
        date: string;
        status: string;
        details: any;
    }>;
}
//# sourceMappingURL=major.d.ts.map