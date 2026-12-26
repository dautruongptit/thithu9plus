-- The score lookup and the choice of an interface language were removed from the product.
DELETE FROM saved_items WHERE kind = 'SCHOOL';
ALTER TABLE user_profiles DROP COLUMN language;
