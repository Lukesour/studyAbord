export interface CompassEduMajorComplete {
    id: string;
    name: string;
    nameEn: string;
    universityId: string;
    universityName: string;
    universityNameEn: string;
    location: string;
    country: string;
    region: string;
    qsRanking?: number;
    timesRanking?: number;
    usNewsRanking?: number;
    degree: 'bachelor' | 'master' | 'phd' | 'diploma' | 'certificate';
    projectIntro: string;
    majorDirection: string;
    projectCategory: string;
    admissionTime: string;
    duration: string;
    tuition: string;
    projectSize?: number;
    averageGPA?: number;
    internationalStudentRatio?: number;
    genderRatio?: string;
    employmentRate?: number;
    averageSalary?: string;
    applicationRequirements: {
        academicRequirements: string[];
        languageRequirements: {
            ielts?: {
                total: number;
                listening?: number;
                reading?: number;
                writing?: number;
                speaking?: number;
                required: boolean;
                note?: string;
            };
            toefl?: {
                total: number;
                listening?: number;
                reading?: number;
                writing?: number;
                speaking?: number;
                required: boolean;
                note?: string;
            };
            gmat?: {
                required: boolean;
                minimumScore?: number;
                averageScore?: number;
                note?: string;
            };
            gre?: {
                required: boolean;
                minimumScore?: number;
                averageScore?: number;
                note?: string;
            };
            other?: Array<{
                testName: string;
                required: boolean;
                score?: string;
                note?: string;
            }>;
        };
        workExperience?: {
            required: boolean;
            minimumYears?: number;
            preferredYears?: number;
            industryPreference?: string[];
            note?: string;
        };
        otherRequirements?: string[];
    };
    applicationTimeline: Array<{
        year: string;
        rounds: Array<{
            round: string;
            openDate?: string;
            deadline: string;
            decisionDate?: string;
            note?: string;
        }>;
    }>;
    coursework: {
        coreClasses: string[];
        electiveClasses?: string[];
        practicalComponents?: string[];
        totalCredits?: number;
        note?: string;
    };
    specializations: Array<{
        name: string;
        nameEn?: string;
        description?: string;
        requiredCourses?: string[];
        careerProspects?: string[];
    }>;
    careerInfo: {
        careerProspects: string[];
        topEmployers?: string[];
        averageStartingSalary?: string;
        salaryRange?: string;
        jobMarketOutlook?: string;
    };
    applicationMaterials: {
        transcripts: boolean;
        personalStatement: boolean;
        recommendationLetters: {
            required: boolean;
            count?: number;
            preferredSources?: string[];
        };
        resume: boolean;
        portfolio?: boolean;
        writingSample?: boolean;
        interviews?: {
            required: boolean;
            type?: string;
        };
        additionalMaterials?: string[];
    };
    scholarshipInfo?: {
        available: boolean;
        types?: string[];
        eligibility?: string[];
        amount?: string;
        applicationProcess?: string;
    };
    careerSupport?: {
        internshipProgram?: boolean;
        careerServices?: boolean;
        alumniNetwork?: boolean;
        jobPlacementRate?: number;
        partnerCompanies?: string[];
    };
    accommodationInfo?: {
        onCampusHousing?: boolean;
        housingGuaranteed?: boolean;
        averageRent?: string;
        housingOptions?: string[];
    };
    livingCosts?: {
        estimatedAnnualCost?: string;
        breakdown?: {
            housing?: string;
            food?: string;
            transportation?: string;
            personalExpenses?: string;
            books?: string;
        };
    };
    internationalStudentInfo?: {
        visaSupport?: boolean;
        orientationProgram?: boolean;
        englishSupport?: boolean;
        culturalSupport?: boolean;
        workPermission?: {
            onCampus?: boolean;
            offCampus?: boolean;
            postGraduation?: string;
        };
    };
    accreditation?: {
        programAccreditation?: string[];
        professionalRecognition?: string[];
        internationalRecognition?: string[];
    };
    metadata: {
        dataSource: 'CompassEdu';
        sourceUrl: string;
        lastUpdated: string;
        scrapedAt: string;
        dataVersion: string;
        screenshots?: string[];
        reliability?: 'high' | 'medium' | 'low';
        notes?: string[];
    };
}
export interface CompassEduMajorSummary {
    id: string;
    name: string;
    nameEn: string;
    universityName: string;
    universityNameEn: string;
    location: string;
    country: string;
    qsRanking?: number;
    degree: string;
    duration: string;
    tuition: string;
    applicationDeadline: string;
    category: string;
    lastUpdated: string;
}
export interface MajorSearchFilters {
    countries?: string[];
    regions?: string[];
    degrees?: string[];
    categories?: string[];
    qsRankingRange?: {
        min?: number;
        max?: number;
    };
    tuitionRange?: {
        min?: number;
        max?: number;
        currency?: string;
    };
    durationRange?: {
        min?: number;
        max?: number;
    };
    languageRequirements?: {
        ieltsMin?: number;
        toeflMin?: number;
        gmatRequired?: boolean;
        greRequired?: boolean;
    };
    applicationDeadline?: {
        from?: string;
        to?: string;
    };
    keywords?: string;
    sortBy?: 'ranking' | 'tuition' | 'deadline' | 'name' | 'updated';
    sortOrder?: 'asc' | 'desc';
    page?: number;
    pageSize?: number;
}
export interface MajorDatabaseSchema {
    majors: {
        id: string;
        name: string;
        name_en: string;
        university_id: string;
        university_name: string;
        university_name_en: string;
        location: string;
        country: string;
        region: string;
        qs_ranking: number | null;
        times_ranking: number | null;
        us_news_ranking: number | null;
        degree: string;
        project_intro: string;
        major_direction: string;
        project_category: string;
        admission_time: string;
        duration: string;
        tuition: string;
        project_size: number | null;
        average_gpa: number | null;
        international_student_ratio: number | null;
        gender_ratio: string | null;
        employment_rate: number | null;
        average_salary: string | null;
        source_url: string;
        last_updated: string;
        scraped_at: string;
        data_version: string;
        reliability: string;
        created_at: string;
        updated_at: string;
    };
    application_requirements: {
        id: string;
        major_id: string;
        academic_requirements: string;
        language_requirements: string;
        work_experience: string | null;
        other_requirements: string | null;
        created_at: string;
        updated_at: string;
    };
    application_timeline: {
        id: string;
        major_id: string;
        year: string;
        round: string;
        open_date: string | null;
        deadline: string;
        decision_date: string | null;
        note: string | null;
        created_at: string;
        updated_at: string;
    };
    coursework: {
        id: string;
        major_id: string;
        course_type: 'core' | 'elective' | 'practical';
        course_name: string;
        course_description: string | null;
        credits: number | null;
        created_at: string;
        updated_at: string;
    };
    specializations: {
        id: string;
        major_id: string;
        name: string;
        name_en: string | null;
        description: string | null;
        required_courses: string | null;
        career_prospects: string | null;
        created_at: string;
        updated_at: string;
    };
    career_info: {
        id: string;
        major_id: string;
        career_prospects: string;
        top_employers: string | null;
        average_starting_salary: string | null;
        salary_range: string | null;
        job_market_outlook: string | null;
        created_at: string;
        updated_at: string;
    };
    application_materials: {
        id: string;
        major_id: string;
        transcripts: boolean;
        personal_statement: boolean;
        recommendation_letters: string;
        resume: boolean;
        portfolio: boolean | null;
        writing_sample: boolean | null;
        interviews: string | null;
        additional_materials: string | null;
        created_at: string;
        updated_at: string;
    };
}
//# sourceMappingURL=compassedu-major.d.ts.map