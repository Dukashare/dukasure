-- Refresh clearly labeled demo sellers with more grounded Nairobi marketplace details.
UPDATE vendors
SET display_name = 'Savannah Tech Hub',
    city = 'Westlands',
    bio = '{"en":"Everyday tech and accessories from a Nairobi electronics shop in Westlands.","sw":"Vifaa vya teknolojia na vifaa saidizi kutoka duka la Nairobi, Westlands."}'::jsonb,
    updated_at = now()
WHERE id = '20000000-0000-4000-8000-000000000002';

UPDATE vendors
SET display_name = 'Kilimani Homewares',
    city = 'Kilimani',
    bio = '{"en":"Useful homeware and kitchen essentials from a neighbourhood shop in Kilimani.","sw":"Vifaa vya nyumbani na jikoni kutoka duka la mtaa wa Kilimani."}'::jsonb,
    updated_at = now()
WHERE id = '20000000-0000-4000-8000-000000000003';

INSERT INTO users (id, firebase_uid, email, display_name, role)
VALUES ('10000000-0000-4000-8000-000000000007', 'demo-vendor-kitchenware', 'kitchenware.demo@dukasure.test', 'Mama Njeri Kitchenware', 'vendor')
ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name, role = EXCLUDED.role, updated_at = now();

INSERT INTO vendors (id, owner_user_id, display_name, status, city, bio)
VALUES (
  '20000000-0000-4000-8000-000000000007',
  '10000000-0000-4000-8000-000000000007',
  'Mama Njeri Kitchenware',
  'verified',
  'Nairobi CBD',
  '{"en":"Practical cookware and serving pieces for Nairobi homes, selected by Mama Njeri.","sw":"Vyombo vya kupikia na kuhudumia chakula kwa nyumba za Nairobi, vilivyochaguliwa na Mama Njeri."}'::jsonb
)
ON CONFLICT (id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  status = EXCLUDED.status,
  city = EXCLUDED.city,
  bio = EXCLUDED.bio,
  updated_at = now();

INSERT INTO products (id, vendor_id, category, name, description, price_kes, stock, image_url, status)
VALUES
  ('30000000-0000-4000-8000-000000000061', '20000000-0000-4000-8000-000000000007', 'home', '{"en":"Stainless Steel Sufuria Set","sw":"Seti ya Sufuria za Chuma"}', '{"en":"A durable stainless steel cookware set for everyday family meals. Demo listing.","sw":"Seti imara ya vyombo vya kupikia vya chuma kwa milo ya kila siku ya familia. Orodha ya onyesho."}', 12500, 8, '/media/kettle.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000062', '20000000-0000-4000-8000-000000000007', 'home', '{"en":"Heavy-Duty Cooking Pot","sw":"Sufuria Imara ya Kupikia"}', '{"en":"A generously sized cooking pot for stews, rice, and family gatherings. Demo listing.","sw":"Sufuria kubwa ya kupikia mchuzi, wali na chakula cha familia. Orodha ya onyesho."}', 4800, 12, '/media/kettle.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000063', '20000000-0000-4000-8000-000000000007', 'home', '{"en":"Woven Table Basket","sw":"Kikapu cha Meza Kilichofumwa"}', '{"en":"A locally inspired woven basket for serving fruit or storing kitchen essentials. Demo listing.","sw":"Kikapu cha ufumaji wa hapa kwa kuhudumia matunda au kuhifadhi vifaa vya jikoni. Orodha ya onyesho."}', 1250, 18, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000064', '20000000-0000-4000-8000-000000000007', 'home', '{"en":"Everyday Chapati Pan","sw":"Sufuria ya Chapati ya Kila Siku"}', '{"en":"A flat pan suited to chapati, pancakes, and quick weekday meals. Demo listing.","sw":"Sufuria tambarare inayofaa kwa chapati, panikeki na milo ya haraka. Orodha ya onyesho."}', 1850, 15, '/media/tray.svg', 'approved')
ON CONFLICT (id) DO UPDATE SET
  vendor_id = EXCLUDED.vendor_id,
  category = EXCLUDED.category,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_kes = EXCLUDED.price_kes,
  stock = EXCLUDED.stock,
  image_url = EXCLUDED.image_url,
  status = EXCLUDED.status,
  updated_at = now();
