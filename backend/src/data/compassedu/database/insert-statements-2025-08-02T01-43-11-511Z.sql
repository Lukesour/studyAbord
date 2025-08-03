-- CompassEdu专业数据插入语句
-- 生成时间: 2025-08-02T01:43:11.512Z

-- majors 表数据
INSERT INTO majors (id, name, name_en, university_id, university_name, university_name_en, location, country, region, qs_ranking, times_ranking, us_news_ranking, degree, project_intro, major_direction, project_category, admission_time, duration, tuition, project_size, average_gpa, international_student_ratio, gender_ratio, employment_rate, average_salary, source_url, last_updated, scraped_at, data_version, reliability, created_at, updated_at) VALUES
('test_mit_finance_001', '麻省理工学院金融硕士', 'Master of Finance', '麻省理工学院', '麻省理工学院', 'Massachusetts Institute of Technology', '马萨诸塞州', '其他', 'Other', 1, NULL, NULL, 'master', '麻省理工学院金融硕士项目是世界顶级的金融教育项目，专注于培养金融领域的领导者。', '金融工程、投资管理、风险管理', 'STEM', '秋季', '12个月', '$80,000', 120, 3.8, 40, '男女比例 6:4', 95, '$150,000', 'https://m.compassedu.hk/major/test/mit-finance', '2025-08-02T01:43:11.507Z', '2025-08-02T01:43:11.509Z', '1.0', 'high', '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('test_stanford_cs_001', '斯坦福大学计算机科学硕士', 'Master of Science in Computer Science', '斯坦福大学', '斯坦福大学', 'Stanford University', '加利福尼亚州', '其他', 'Other', 2, NULL, NULL, 'master', '斯坦福大学计算机科学硕士项目是全球最顶尖的计算机科学教育项目之一。', '人工智能、机器学习、系统、理论计算机科学', 'STEM', '秋季', '18个月', '$75,000', 200, 3.9, 45, '男女比例 7:3', 98, '$180,000', 'https://m.compassedu.hk/major/test/stanford-cs', '2025-08-02T01:43:11.508Z', '2025-08-02T01:43:11.510Z', '1.0', 'high', '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z');

-- applicationRequirements 表数据
INSERT INTO applicationRequirements (id, major_id, academic_requirements, language_requirements, work_experience, other_requirements, created_at, updated_at) VALUES
('8fc4c6d5-c6ea-4290-ba41-49659326a9c5', 'test_mit_finance_001', '["学士学位","GPA 3.5以上","GMAT 700+或GRE同等成绩"]', '{"ielts":{"total":7,"listening":6.5,"reading":6.5,"writing":6.5,"speaking":6.5,"required":true},"toefl":{"total":100,"requirements":"各部分不低于25分","required":true},"gmat":{"required":true,"score":"700+"},"gre":{"required":false,"score":"可替代GMAT"}}', NULL, '[]', '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('a9197b2b-ae7c-4f92-8c33-f7764a799793', 'test_stanford_cs_001', '["计算机科学或相关专业学士学位","GPA 3.7以上","GRE成绩"]', '{"ielts":{"total":7,"required":true},"toefl":{"total":100,"required":true},"gre":{"required":true,"score":"建议320+"}}', NULL, '[]', '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z');

-- applicationTimeline 表数据
INSERT INTO applicationTimeline (id, major_id, year, round, open_date, deadline, decision_date, note, created_at, updated_at) VALUES
('acd0c61e-298f-4808-a705-24caf3973167', 'test_mit_finance_001', '2025Fall', 'Round 1', NULL, '2024-10-15', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('c1aaf20e-52b4-4088-9789-e9e071f324a9', 'test_mit_finance_001', '2025Fall', 'Round 2', NULL, '2024-12-15', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('bf8f378a-259d-4016-a7d0-bbb7706e2f22', 'test_mit_finance_001', '2025Fall', 'Round 3', NULL, '2025-02-15', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('9a00a5aa-a7a8-4f66-822f-638132b77677', 'test_stanford_cs_001', '2025Fall', 'Regular Decision', NULL, '2024-12-01', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z');

-- coursework 表数据
INSERT INTO coursework (id, major_id, course_type, course_name, course_description, credits, created_at, updated_at) VALUES
('daa600d6-68ca-4b0b-b054-0dc51e3b8266', 'test_mit_finance_001', 'core', '金融理论与实践', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('c3c160d7-d4ab-4317-b276-68361ccd3fea', 'test_mit_finance_001', 'core', '投资组合管理', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('b583fe48-da0f-466f-9f5c-3b48fd7c268f', 'test_mit_finance_001', 'core', '衍生品定价', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('805cf65d-f604-45f8-8ac6-0c8cbfeebf5f', 'test_mit_finance_001', 'core', '风险管理', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('f8504ea0-7d5d-4b7f-94c1-79b451284a70', 'test_mit_finance_001', 'core', '公司金融', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('7dc3b3a6-9304-49e9-8009-8ca8906b7bda', 'test_mit_finance_001', 'core', '金融建模', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('1c3889b5-a387-4896-8083-28f68c504331', 'test_stanford_cs_001', 'core', '机器学习', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('54f55d4d-0449-483d-b195-24f2d5797cc6', 'test_stanford_cs_001', 'core', '深度学习', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('a94a787b-ec38-4167-80fb-6b427c3e0fbd', 'test_stanford_cs_001', 'core', '计算机视觉', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('8fe19085-f413-4e6c-ad02-d2b60aac55e1', 'test_stanford_cs_001', 'core', '自然语言处理', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('8a82196b-ad73-4ff2-9789-7a8b2dc8328a', 'test_stanford_cs_001', 'core', '分布式系统', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('ce64aadb-5e0a-4bf9-aec4-83e8655b4235', 'test_stanford_cs_001', 'core', '算法设计与分析', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z');

-- specializations 表数据
INSERT INTO specializations (id, major_id, name, name_en, description, required_courses, career_prospects, created_at, updated_at) VALUES
('815a11db-459b-4812-bfe5-e5880e23bc5d', 'test_mit_finance_001', '金融工程', NULL, '金融工程专业方向', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('213e297f-96ae-4137-abf2-0c959e4c3492', 'test_mit_finance_001', '投资管理', NULL, '投资管理专业方向', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('e1f8fe68-22de-46cf-a942-069e02054012', 'test_mit_finance_001', '风险管理', NULL, '风险管理专业方向', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('06f46d5f-d50d-476a-a093-e81c3cbc1f23', 'test_stanford_cs_001', '人工智能', NULL, '人工智能专业方向', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('f6cd9490-be16-458d-9bc7-bf19e39ca7fe', 'test_stanford_cs_001', '机器学习', NULL, '机器学习专业方向', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('4e84983b-4ff0-4aa1-84ff-ade7a487b05f', 'test_stanford_cs_001', '计算机系统', NULL, '计算机系统专业方向', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('a2c42403-4957-41b6-8d1c-28a8200043bb', 'test_stanford_cs_001', '理论计算机科学', NULL, '理论计算机科学专业方向', NULL, NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z');

-- careerInfo 表数据
INSERT INTO careerInfo (id, major_id, career_prospects, top_employers, average_starting_salary, salary_range, job_market_outlook, created_at, updated_at) VALUES
('18a37a5e-af2a-46ea-8e68-dcb5a7c521e3', 'test_mit_finance_001', '["投资银行家","资产管理师","风险管理师","金融分析师","财务顾问"]', NULL, '$150,000', NULL, '就业前景良好', '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('ad082e45-4751-4982-9c18-4829346e688b', 'test_stanford_cs_001', '["软件工程师","数据科学家","产品经理","系统架构师","技术顾问"]', NULL, '$180,000', NULL, '就业前景良好', '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z');

-- applicationMaterials 表数据
INSERT INTO applicationMaterials (id, major_id, transcripts, personal_statement, recommendation_letters, resume, portfolio, writing_sample, interviews, additional_materials, created_at, updated_at) VALUES
('ef459d41-80cc-4166-85ec-2949595c52d9', 'test_mit_finance_001', true, true, '{"required":true,"count":2,"preferredSources":["学术推荐人","职业推荐人"]}', true, NULL, NULL, '{"required":false,"type":"可能需要面试"}', NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z'),
('27a90a85-c46a-401c-974f-30ae3243eb4e', 'test_stanford_cs_001', true, true, '{"required":true,"count":2,"preferredSources":["学术推荐人","职业推荐人"]}', true, NULL, NULL, '{"required":false,"type":"可能需要面试"}', NULL, '2025-08-02T01:43:11.510Z', '2025-08-02T01:43:11.510Z');

