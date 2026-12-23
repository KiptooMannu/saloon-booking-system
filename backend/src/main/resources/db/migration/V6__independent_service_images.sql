-- Assign independent editorial studio photos generated for SalonFlow
-- Hair services
UPDATE services SET image_url = '/images/services/photos/hair-braids.jpg' WHERE id = 'svc-braids';
UPDATE services SET image_url = '/images/services/photos/hair-locs.jpg' WHERE id = 'svc-locs';
UPDATE services SET image_url = '/images/services/photos/hair-silk-press.jpg' WHERE id = 'svc-silk-press';
UPDATE services SET image_url = '/images/services/photos/hair-salon.jpg' WHERE id = 'svc-weave';

-- Tattoo studio services (12/12 completely unique photos)
UPDATE services SET image_url = '/images/services/photos/tattoo.jpg' WHERE id = 'svc-tattoo-fine-line';
UPDATE services SET image_url = '/images/services/photos/tattoo-minimalist.jpg' WHERE id = 'svc-tattoo-minimal';
UPDATE services SET image_url = '/images/services/photos/tattoo-lettering.jpg' WHERE id = 'svc-tattoo-lettering';
UPDATE services SET image_url = '/images/services/photos/tattoo-4.jpg' WHERE id = 'svc-tattoo-blackwork';
UPDATE services SET image_url = '/images/services/photos/tattoo-traditional.jpg' WHERE id = 'svc-tattoo-traditional';
UPDATE services SET image_url = '/images/services/photos/tattoo-realism.jpg' WHERE id = 'svc-tattoo-realism';
UPDATE services SET image_url = '/images/services/photos/tattoo-watercolor.jpg' WHERE id = 'svc-tattoo-watercolor';
UPDATE services SET image_url = '/images/services/photos/pexels-4123895.jpg' WHERE id = 'svc-tattoo-ornamental';
UPDATE services SET image_url = '/images/services/photos/tattoo-dotwork.jpg' WHERE id = 'svc-tattoo-dotwork';
UPDATE services SET image_url = '/images/services/photos/tattoo-1.jpg' WHERE id = 'svc-tattoo-japanese';
UPDATE services SET image_url = '/images/services/photos/pexels-4123823.jpg' WHERE id = 'svc-tattoo-coverup';
UPDATE services SET image_url = '/images/services/photos/tattoo-touchup.jpg' WHERE id = 'svc-tattoo-touchup';

-- Piercing services
UPDATE services SET image_url = '/images/services/photos/piercing-ear.jpg' WHERE id = 'svc-piercing-ear';
UPDATE services SET image_url = '/images/services/photos/piercing-cartilage.jpg' WHERE id = 'svc-piercing-cartilage';
UPDATE services SET image_url = '/images/services/photos/beauty.jpg' WHERE id = 'svc-piercing-facial';
