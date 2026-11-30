-- 样张数据：用于首次打开时不出现空页面。
-- 每张样张在卡片上都有「样张」标记；管理员可在后台一键清空。
INSERT INTO notes (
  id, course, course_key, body, tag, status, is_seed, demo_yes, demo_no,
  creator_hash, created_at, updated_at
) VALUES
('seed-01', '高等数学（上）', '高等数学（上）', '作业每周一次，考前把历年卷刷两遍，85 不难，但别翘习题课。', 'hard', 'visible', 1, 31, 4, 'seed-01', strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 hour'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 hour')),
('seed-02', '电影鉴赏', '电影鉴赏', '每周看一部片，期末交一篇 800 字影评，不点名，真的适合水学分。', 'water', 'visible', 1, 47, 6, 'seed-02', strftime('%Y-%m-%dT%H:%M:%SZ','now','-2 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-2 hours')),
('seed-03', '数据结构', '数据结构', '代码量比想象大，但把项目认真写完，面试时真的能救命。', 'useful', 'visible', 1, 38, 2, 'seed-03', strftime('%Y-%m-%dT%H:%M:%SZ','now','-3 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-3 hours')),
('seed-04', '大学物理', '大学物理', '平时分给得大方，期末半开卷，公式抄全就能过，但课是真的硬。', 'hard', 'visible', 1, 22, 9, 'seed-04', strftime('%Y-%m-%dT%H:%M:%SZ','now','-5 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-5 hours')),
('seed-05', '社会心理学', '社会心理学', '老师讲的案例比教材好看，期末开卷，建议坐前排。', 'useful', 'visible', 1, 19, 3, 'seed-05', strftime('%Y-%m-%dT%H:%M:%SZ','now','-7 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-7 hours')),
('seed-06', '线性代数', '线性代数', '听懂和会做题是两回事，习题课一定去，不然期末现场学会。', 'hard', 'visible', 1, 28, 5, 'seed-06', strftime('%Y-%m-%dT%H:%M:%SZ','now','-9 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-9 hours')),
('seed-07', '中国现代文学', '中国现代文学', '每周读一篇小说，讨论课要发言，想混过去不太行，但读到好东西。', 'useful', 'visible', 1, 16, 2, 'seed-07', strftime('%Y-%m-%dT%H:%M:%SZ','now','-11 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-11 hours')),
('seed-08', '经济学原理', '经济学原理', '没有点名，作业是两次小论文，给分中规中矩，适合作通识。', 'water', 'visible', 1, 12, 7, 'seed-08', strftime('%Y-%m-%dT%H:%M:%SZ','now','-14 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-14 hours')),
('seed-09', '操作系统', '操作系统', '实验四个，最后一个 shell 很难但助教很给力，认真做能学到东西。', 'hard', 'visible', 1, 24, 1, 'seed-09', strftime('%Y-%m-%dT%H:%M:%SZ','now','-18 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-18 hours')),
('seed-10', '英语视听说', '英语视听说', '每节课都要开口，社恐慎选；但期末是小组展示，给分不低。', 'hard', 'visible', 1, 11, 13, 'seed-10', strftime('%Y-%m-%dT%H:%M:%SZ','now','-21 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-21 hours')),
('seed-11', '设计基础', '设计基础', '作业量看老师，但展评时能听到很多真话，作品集能直接用。', 'useful', 'visible', 1, 21, 2, 'seed-11', strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day')),
('seed-12', '马克思主义基本原理', '马克思主义基本原理', '背就完事，重点在最后一节课，开卷但题量不小。', 'water', 'visible', 1, 33, 11, 'seed-12', strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day','-3 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day','-3 hours')),
('seed-13', 'Python 程序设计', 'python 程序设计', '零基础友好，期末做一个小项目，代码可以现学，但别拖到最后一周。', 'useful', 'visible', 1, 42, 4, 'seed-13', strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day','-8 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day','-8 hours')),
('seed-14', '概率论与数理统计', '概率论与数理统计', '前半学期轻松，后半学期突然上强度，别在前八周摸鱼。', 'hard', 'visible', 1, 26, 3, 'seed-14', strftime('%Y-%m-%dT%H:%M:%SZ','now','-2 days'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-2 days')),
('seed-15', '电影声音设计', '电影声音设计', '小众但有意思，作业是给片段重新做声音，设备借得到。', 'useful', 'visible', 1, 9, 0, 'seed-15', strftime('%Y-%m-%dT%H:%M:%SZ','now','-2 days','-6 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-2 days','-6 hours')),
('seed-16', '体育（羽毛球）', '体育（羽毛球）', '点名严，但运动量不大，期末对打合格就行。', 'water', 'visible', 1, 14, 6, 'seed-16', strftime('%Y-%m-%dT%H:%M:%SZ','now','-3 days'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-3 days')),
('seed-17', '西方哲学史', '西方哲学史', '阅读量很大，讨论课会点名，喜欢的人很上头，不喜欢的很痛苦。', 'hard', 'visible', 1, 17, 12, 'seed-17', strftime('%Y-%m-%dT%H:%M:%SZ','now','-3 days','-9 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-3 days','-9 hours')),
('seed-18', '创新创业基础', '创新创业基础', '小组作业占大头，队友比课程重要，选课前先组队。', 'water', 'visible', 1, 20, 15, 'seed-18', strftime('%Y-%m-%dT%H:%M:%SZ','now','-4 days'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-4 days'));
