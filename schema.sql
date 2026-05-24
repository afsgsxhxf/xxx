-- ============================================================
-- CET Peer Link — 数据库表结构 (Supabase / PostgreSQL)
-- ============================================================

-- 1. 用户扩展资料表（关联 Supabase auth.users）
CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role          TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'pending_tutor', 'tutor')),
  nickname      TEXT NOT NULL,
  avatar_url    TEXT,
  real_name     TEXT,
  university    TEXT,
  phone         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. 导师审核申请表
CREATE TABLE tutor_applications (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  real_name         TEXT NOT NULL,
  university        TEXT NOT NULL,
  cet_type          TEXT NOT NULL CHECK (cet_type IN ('CET-4', 'CET-6')),
  cet_score         SMALLINT NOT NULL CHECK (cet_score >= 590 AND cet_score <= 710),
  cet_transcript_url TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  review_notes      TEXT,
  reviewed_by       UUID REFERENCES profiles(id),
  reviewed_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_tutor_applications_user ON tutor_applications(user_id);
CREATE INDEX idx_tutor_applications_status ON tutor_applications(status);

-- 3. 导师资料表（审核通过后自动创建）
CREATE TABLE tutor_profiles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  bio             TEXT,
  specialties     TEXT[] DEFAULT '{}',
  cet_type        TEXT NOT NULL DEFAULT 'CET-6' CHECK (cet_type IN ('CET-4', 'CET-6')),
  cet_score       SMALLINT NOT NULL DEFAULT 590 CHECK (cet_score >= 590 AND cet_score <= 710),
  monthly_fee     NUMERIC(6,2) NOT NULL CHECK (monthly_fee >= 50 AND monthly_fee <= 100),
  rating          NUMERIC(2,1) NOT NULL DEFAULT 5.0 CHECK (rating >= 0 AND rating <= 5),
  total_students  INT NOT NULL DEFAULT 0,
  total_sessions  INT NOT NULL DEFAULT 0,
  is_available    BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_tutor_profiles_fee ON tutor_profiles(monthly_fee);
CREATE INDEX idx_tutor_profiles_score ON tutor_profiles(cet_score DESC);
CREATE INDEX idx_tutor_profiles_rating ON tutor_profiles(rating DESC);

-- 4. 订阅表（学生向导师按月购买）
-- 状态机：pending_payment → active(30天) → pending_review → completed
CREATE TABLE subscriptions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id      UUID NOT NULL REFERENCES profiles(id),
  tutor_id        UUID NOT NULL REFERENCES profiles(id),
  monthly_fee     NUMERIC(6,2) NOT NULL CHECK (monthly_fee >= 50 AND monthly_fee <= 100),
  platform_fee    NUMERIC(6,2) NOT NULL,
  tutor_earning   NUMERIC(6,2) NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'active', 'pending_review', 'completed', 'cancelled')),
  started_at      DATE NOT NULL DEFAULT CURRENT_DATE,
  expires_at      DATE NOT NULL,
  paid_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_platform_fee CHECK (platform_fee = ROUND(monthly_fee * 0.1, 2)),
  CONSTRAINT chk_tutor_earning CHECK (tutor_earning = monthly_fee - platform_fee)
);

CREATE INDEX idx_subscriptions_student ON subscriptions(student_id);
CREATE INDEX idx_subscriptions_tutor ON subscriptions(tutor_id);
CREATE INDEX idx_subscriptions_status ON subscriptions(status);

-- 5. 导师可预约时段表
CREATE TABLE availabilities (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tutor_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  day_of_week   SMALLINT NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time    TIME NOT NULL,
  end_time      TIME NOT NULL,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_time_range CHECK (start_time < end_time),
  CONSTRAINT uq_tutor_day_time UNIQUE (tutor_id, day_of_week, start_time)
);

CREATE INDEX idx_availabilities_tutor ON availabilities(tutor_id, is_active);

-- 6. 教学会话表
CREATE TABLE sessions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id   UUID NOT NULL REFERENCES subscriptions(id),
  student_id        UUID NOT NULL REFERENCES profiles(id),
  tutor_id          UUID NOT NULL REFERENCES profiles(id),
  availability_id   UUID REFERENCES availabilities(id),
  scheduled_at      TIMESTAMPTZ NOT NULL,
  duration_minutes  SMALLINT NOT NULL DEFAULT 60,
  status            TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled')),
  notes             TEXT,
  meeting_link      TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sessions_subscription ON sessions(subscription_id);
CREATE INDEX idx_sessions_student ON sessions(student_id);
CREATE INDEX idx_sessions_tutor ON sessions(tutor_id);
CREATE INDEX idx_sessions_availability ON sessions(availability_id);
CREATE INDEX idx_sessions_scheduled ON sessions(scheduled_at) WHERE status = 'scheduled';

-- 7. 评价表（关联订阅和会话）
CREATE TABLE reviews (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID REFERENCES subscriptions(id),
  session_id      UUID REFERENCES sessions(id),
  student_id      UUID NOT NULL REFERENCES profiles(id),
  tutor_id        UUID NOT NULL REFERENCES profiles(id),
  rating          SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_reviews_tutor ON reviews(tutor_id);
CREATE INDEX idx_reviews_session ON reviews(session_id);

-- 8. 支付记录表
CREATE TABLE payments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES subscriptions(id),
  student_id      UUID NOT NULL REFERENCES profiles(id),
  tutor_id        UUID NOT NULL REFERENCES profiles(id),
  amount          NUMERIC(6,2) NOT NULL,
  platform_fee    NUMERIC(6,2) NOT NULL,
  tutor_earning   NUMERIC(6,2) NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  payment_method  TEXT,
  paid_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_payments_student ON payments(student_id);
CREATE INDEX idx_payments_tutor ON payments(tutor_id);
CREATE INDEX idx_payments_subscription ON payments(subscription_id);

-- 9. 消息表
CREATE TABLE messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id       UUID NOT NULL REFERENCES profiles(id),
  receiver_id     UUID NOT NULL REFERENCES profiles(id),
  subscription_id UUID REFERENCES subscriptions(id),
  content         TEXT NOT NULL,
  is_read         BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_conversation ON messages(sender_id, receiver_id);
CREATE INDEX idx_messages_unread ON messages(receiver_id, is_read) WHERE is_read = false;

-- ============================================================
-- 触发器：自动更新 updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_tutor_applications_updated_at
  BEFORE UPDATE ON tutor_applications FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_tutor_profiles_updated_at
  BEFORE UPDATE ON tutor_profiles FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_availabilities_updated_at
  BEFORE UPDATE ON availabilities FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_sessions_updated_at
  BEFORE UPDATE ON sessions FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- ============================================================
-- RLS (Row Level Security) 策略
-- ============================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tutor_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE tutor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE availabilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- profiles: 用户可读所有、仅可改自己
CREATE POLICY "profiles_read_all" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (auth.uid() = id);

-- tutor_profiles: 所有人可读、仅本人可改
CREATE POLICY "tutor_profiles_read_all" ON tutor_profiles FOR SELECT USING (true);
CREATE POLICY "tutor_profiles_insert_own" ON tutor_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tutor_profiles_update_own" ON tutor_profiles FOR UPDATE USING (auth.uid() = user_id);

-- tutor_applications: 本人可读写
CREATE POLICY "tutor_applications_own" ON tutor_applications FOR ALL USING (auth.uid() = user_id);

-- availabilities: 所有人可读、仅本人可编辑
CREATE POLICY "availabilities_read_all" ON availabilities FOR SELECT USING (true);
CREATE POLICY "availabilities_update_own" ON availabilities FOR ALL USING (auth.uid() = tutor_id);

-- subscriptions: 相关学生或导师可读
CREATE POLICY "subscriptions_involved" ON subscriptions FOR SELECT
  USING (auth.uid() = student_id OR auth.uid() = tutor_id);
CREATE POLICY "subscriptions_insert_student" ON subscriptions FOR INSERT
  WITH CHECK (auth.uid() = student_id);

-- sessions: 相关方可读写
CREATE POLICY "sessions_involved" ON sessions FOR ALL
  USING (auth.uid() = student_id OR auth.uid() = tutor_id);

-- reviews: 所有人可读、学生可写
CREATE POLICY "reviews_read_all" ON reviews FOR SELECT USING (true);
CREATE POLICY "reviews_insert_student" ON reviews FOR INSERT WITH CHECK (auth.uid() = student_id);

-- payments: 相关方可读
CREATE POLICY "payments_involved" ON payments FOR SELECT
  USING (auth.uid() = student_id OR auth.uid() = tutor_id);

-- messages: 收发方可读写
CREATE POLICY "messages_involved" ON messages FOR ALL
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);