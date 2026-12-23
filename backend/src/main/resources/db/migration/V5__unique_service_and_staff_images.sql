-- Assign matched, distinct service photos
-- Clear legacy hardcoded stock avatar defaults so specialists render initials until a real photo is uploaded via Admin -> Employees.
UPDATE employees SET avatar_url = '' WHERE avatar_url = '/images/user/user-01.jpg';
UPDATE users SET avatar_url = '' WHERE avatar_url = '/images/user/user-01.jpg';

-- Hair services
UPDATE services SET image_url = '/images/services/photos/haircut.jpg' WHERE id = 'svc-cut';
UPDATE services SET image_url = '/images/services/photos/hair-salon.jpg' WHERE id = 'svc-colour';
UPDATE services SET image_url = '/images/services/photos/pexels-3992874.jpg' WHERE id = 'svc-blowout';
UPDATE services SET image_url = '/images/services/photos/pexels-3993449.jpg' WHERE id = 'svc-deep-condition';
UPDATE services SET image_url = '/images/services/photos/hair-salon.jpg' WHERE id = 'svc-silk-press';
UPDATE services SET image_url = '/images/services/photos/pexels-3992874.jpg' WHERE id = 'svc-braids';
UPDATE services SET image_url = '/images/services/photos/pexels-3993449.jpg' WHERE id = 'svc-locs';
UPDATE services SET image_url = '/images/services/photos/haircut.jpg' WHERE id = 'svc-weave';

-- Nail services (6 unique photos)
UPDATE services SET image_url = '/images/services/photos/pexels-3997386.jpg' WHERE id = 'svc-manicure';
UPDATE services SET image_url = '/images/services/photos/nails-spa-pedicure.jpg' WHERE id = 'svc-pedicure';
UPDATE services SET image_url = '/images/services/photos/nails-manicure-art.jpg' WHERE id = 'svc-gel-mani';
UPDATE services SET image_url = '/images/services/photos/pexels-3997391.jpg' WHERE id = 'svc-acrylic';
UPDATE services SET image_url = '/images/services/photos/nails.jpg' WHERE id = 'svc-nail-art';
UPDATE services SET image_url = '/images/services/photos/pexels-3997379.jpg' WHERE id = 'svc-bio-gel';

-- Beauty & Spa services
UPDATE services SET image_url = '/images/services/photos/pexels-3997989.jpg' WHERE id = 'svc-facial';
UPDATE services SET image_url = '/images/services/photos/beauty.jpg' WHERE id = 'svc-makeup';
UPDATE services SET image_url = '/images/services/photos/beauty-lashes-brows.jpg' WHERE id = 'svc-brows';
UPDATE services SET image_url = '/images/services/photos/beauty-lashes-brows.jpg' WHERE id = 'svc-lashes';
UPDATE services SET image_url = '/images/services/photos/beauty.jpg' WHERE id = 'svc-microblading';
UPDATE services SET image_url = '/images/services/photos/pexels-3997992.jpg' WHERE id = 'svc-massage';
UPDATE services SET image_url = '/images/services/photos/pexels-3997985.jpg' WHERE id = 'svc-wax';

-- Barber services
UPDATE services SET image_url = '/images/services/photos/pexels-1813346.jpg' WHERE id = 'svc-barber-cut';
UPDATE services SET image_url = '/images/services/photos/haircut.jpg' WHERE id = 'svc-fade';
UPDATE services SET image_url = '/images/services/photos/barber.jpg' WHERE id = 'svc-beard';
UPDATE services SET image_url = '/images/services/photos/spa.jpg' WHERE id = 'svc-hot-towel';

-- Tattoo studio services (rotated across 5 real tattoo photos)
UPDATE services SET image_url = '/images/services/photos/tattoo.jpg' WHERE id = 'svc-tattoo-fine-line';
UPDATE services SET image_url = '/images/services/photos/pexels-4123823.jpg' WHERE id = 'svc-tattoo-minimal';
UPDATE services SET image_url = '/images/services/photos/pexels-4123895.jpg' WHERE id = 'svc-tattoo-lettering';
UPDATE services SET image_url = '/images/services/photos/tattoo-4.jpg' WHERE id = 'svc-tattoo-blackwork';
UPDATE services SET image_url = '/images/services/photos/tattoo-1.jpg' WHERE id = 'svc-tattoo-traditional';
UPDATE services SET image_url = '/images/services/photos/tattoo-1.jpg' WHERE id = 'svc-tattoo-realism';
UPDATE services SET image_url = '/images/services/photos/tattoo.jpg' WHERE id = 'svc-tattoo-watercolor';
UPDATE services SET image_url = '/images/services/photos/pexels-4123895.jpg' WHERE id = 'svc-tattoo-ornamental';
UPDATE services SET image_url = '/images/services/photos/tattoo-4.jpg' WHERE id = 'svc-tattoo-dotwork';
UPDATE services SET image_url = '/images/services/photos/tattoo-1.jpg' WHERE id = 'svc-tattoo-japanese';
UPDATE services SET image_url = '/images/services/photos/pexels-4123823.jpg' WHERE id = 'svc-tattoo-coverup';
UPDATE services SET image_url = '/images/services/photos/tattoo-4.jpg' WHERE id = 'svc-tattoo-touchup';

-- Piercing services (replace unrelated stock photo with studio work shot)
UPDATE services SET image_url = '/images/services/photos/pexels-4123823.jpg' WHERE id IN ('svc-piercing-ear', 'svc-piercing-cartilage', 'svc-piercing-facial');
