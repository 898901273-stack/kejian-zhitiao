-- 体系区分：远景 / 大院。
-- 旧纸条默认归入远景，避免改变已有内容的归属。
ALTER TABLE notes ADD COLUMN college TEXT NOT NULL DEFAULT 'yuanjing';

CREATE INDEX IF NOT EXISTS idx_notes_college
  ON notes (college, status, created_at DESC);

-- 每张纸条下的匿名留言 / 提问。
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  note_id TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
  is_seed INTEGER NOT NULL DEFAULT 0,
  creator_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (note_id) REFERENCES notes (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_comments_note
  ON comments (note_id, status, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_comments_creator
  ON comments (creator_hash, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_comments_once
  ON comments (creator_hash, note_id, body);

-- 大院示例纸条，让首次打开时两个体系都有内容。
INSERT INTO notes (
  id, course, course_key, body, tag, status, is_seed, demo_yes, demo_no,
  creator_hash, created_at, updated_at, college
) VALUES
('seed-dy-01', '电路分析基础', '电路分析基础', '实验报告每周一份，考试计算量大，但把课后题刷完能稳过。', 'hard', 'visible', 1, 18, 5, 'seed-dy-01', strftime('%Y-%m-%dT%H:%M:%SZ','now','-2 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-2 hours'), 'dayuan'),
('seed-dy-02', '机械制图', '机械制图', '画图作业很花时间，CAD 要早点学，期末闭卷考空间想象。', 'hard', 'visible', 1, 14, 6, 'seed-dy-02', strftime('%Y-%m-%dT%H:%M:%SZ','now','-5 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-5 hours'), 'dayuan'),
('seed-dy-03', '工程力学', '工程力学', '上课节奏快，作业占分高，考前一定要把例题重做一遍。', 'hard', 'visible', 1, 21, 4, 'seed-dy-03', strftime('%Y-%m-%dT%H:%M:%SZ','now','-9 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-9 hours'), 'dayuan'),
('seed-dy-04', '信号与系统', '信号与系统', '公式多但套路固定，实验别拖到最后，能学到真东西。', 'useful', 'visible', 1, 17, 3, 'seed-dy-04', strftime('%Y-%m-%dT%H:%M:%SZ','now','-14 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-14 hours'), 'dayuan'),
('seed-dy-05', '土木工程材料', '土木工程材料', '实验多、报告多，给分看平时，适合作专业课入门。', 'useful', 'visible', 1, 11, 2, 'seed-dy-05', strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day'), 'dayuan'),
('seed-dy-06', '金工实习', '金工实习', '一周车间轮转，累但好玩，报告认真写基本都能过。', 'water', 'visible', 1, 25, 8, 'seed-dy-06', strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day','-6 hours'), strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day','-6 hours'), 'dayuan');

-- 少量示例留言，让留言功能首次打开不是空的；同样可在后台清空样张。
INSERT INTO comments (id, note_id, body, status, is_seed, creator_hash, created_at) VALUES
('seed-c-01', 'seed-01', '习题课不去会扣平时分吗？', 'visible', 1, 'seed-c-01', strftime('%Y-%m-%dT%H:%M:%SZ','now','-40 minutes')),
('seed-c-02', 'seed-02', '期末影评有字数下限吗？', 'visible', 1, 'seed-c-02', strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 hour')),
('seed-c-03', 'seed-06', '线性代数是半开卷还是闭卷？', 'visible', 1, 'seed-c-03', strftime('%Y-%m-%dT%H:%M:%SZ','now','-2 hours')),
('seed-c-04', 'seed-dy-01', '实验报告要手写还是电子版？', 'visible', 1, 'seed-c-04', strftime('%Y-%m-%dT%H:%M:%SZ','now','-30 minutes')),
('seed-c-05', 'seed-dy-06', '金工实习要自己带工作服吗？', 'visible', 1, 'seed-c-05', strftime('%Y-%m-%dT%H:%M:%SZ','now','-3 hours'));
