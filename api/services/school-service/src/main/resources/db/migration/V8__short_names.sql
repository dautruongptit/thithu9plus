-- The short names students know the schools by, kept in the name so that a search for them finds the school.
-- KHA already carries (NEU) from V7.
UPDATE schools SET name = CONCAT(name, ' (HUST)') WHERE code = 'BKA' AND name NOT LIKE '%(HUST)%';
UPDATE schools SET name = CONCAT(name, ' (FTU)') WHERE code = 'NTH' AND name NOT LIKE '%(FTU)%';
UPDATE schools SET name = CONCAT(name, ' (UET)') WHERE code = 'QHI' AND name NOT LIKE '%(UET)%';
UPDATE schools SET name = CONCAT(name, ' (HCMUT)') WHERE code = 'QSB' AND name NOT LIKE '%(HCMUT)%';
UPDATE schools SET name = CONCAT(name, ' (DUT)') WHERE code = 'DDK' AND name NOT LIKE '%(DUT)%';
