-- The police university of technology and logistics (HCN) became the security technology academy (KTH)
-- in October 2025. Its row is renamed, so that what points at the school still does.
UPDATE schools SET code = 'KTH', name = 'Học viện Kỹ thuật và Công nghệ an ninh (tên cũ: Đại học Kỹ thuật - Hậu cần CAND)',
    website = 'https://hvktcnan.bocongan.gov.vn/' WHERE code = 'HCN';
INSERT INTO retired_school_codes (code)
SELECT 'HCN' FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM retired_school_codes WHERE code = 'HCN');
