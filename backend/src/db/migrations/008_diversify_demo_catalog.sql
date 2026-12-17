-- Extend the demo catalog with a broader mix of practical, seasonal, and
-- everyday listings across every storefront category.

INSERT INTO products (id, vendor_id, category, name, description, price_kes, stock, image_url, status)
VALUES
  ('30000000-0000-4000-8000-000000000061', '20000000-0000-4000-8000-000000000001', 'fashion',
   '{"en":"Ankara Midi Skirt","sw":"Sketi ya Kati ya Ankara"}',
   '{"en":"A colourful Ankara midi skirt with an everyday comfortable fit.","sw":"Sketi ya kati ya Ankara yenye rangi na muundo wa starehe wa kila siku."}',
   1950, 20, '/media/shirt.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000062', '20000000-0000-4000-8000-000000000001', 'fashion',
   '{"en":"Leather Comfort Sandals","sw":"Sandali za Ngozi"}',
   '{"en":"Open leather sandals designed for warm weather and easy walking.","sw":"Sandali za ngozi wazi zilizoundwa kwa hali ya hewa ya joto na kutembea kwa urahisi."}',
   2300, 18, '/media/sneakers.svg', 'approved'),

  ('30000000-0000-4000-8000-000000000063', '20000000-0000-4000-8000-000000000002', 'electronics',
   '{"en":"True Wireless Earbuds","sw":"Vipokea sauti vya Kichwani"}',
   '{"en":"Compact wireless earbuds with a portable charging case.","sw":"Vipokea sauti vidogo visivyokuwa na waya vilivyo na kisanduku cha kuchaji."}',
   2750, 30, '/media/headphones.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000064', '20000000-0000-4000-8000-000000000002', 'electronics',
   '{"en":"Foldable Phone Stand","sw":"Kishikilio cha Simu"}',
   '{"en":"A foldable desk stand for calls, video, and hands-free browsing.","sw":"Kishikilio cha dawati kinachokunjwa kwa simu, video, na kuvinjari bila mikono."}',
   850, 42, '/media/speaker.svg', 'approved'),

  ('30000000-0000-4000-8000-000000000065', '20000000-0000-4000-8000-000000000003', 'home',
   '{"en":"Glass Cafetiere","sw":"Chombo cha Kahawa"}',
   '{"en":"A heat-resistant glass cafetiere for slow brewed coffee at home.","sw":"Chombo cha kahawa cha glasi kinachostahimili joto kwa kahawa ya nyumbani."}',
   1250, 24, '/media/kettle.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000066', '20000000-0000-4000-8000-000000000003', 'home',
   '{"en":"Bamboo Bathroom Shelf","sw":"Rafu ya Bambu"}',
   '{"en":"A compact bamboo shelf for toiletries and bathroom essentials.","sw":"Rafu ndogo ya bambu kwa bidhaa na mahitaji ya bafuni."}',
   2800, 15, '/media/basket.jpg', 'approved'),

  ('30000000-0000-4000-8000-000000000067', '20000000-0000-4000-8000-000000000004', 'beauty',
   '{"en":"Hydration Travel Duo","sw":"Seti ndogo ya Unyevu"}',
   '{"en":"A travel-size cleanser and moisturiser set for simple daily skincare.","sw":"Seti ndogo ya kusafiri ya kisafishaji na kulainisha kwa utunzaji wa kila siku."}',
   1600, 35, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000068', '20000000-0000-4000-8000-000000000004', 'beauty',
   '{"en":"Beard Grooming Oil","sw":"Mafuta ya Kinywahi"}',
   '{"en":"A lightweight grooming oil to soften and condition facial hair.","sw":"Mafuta mepesi ya kutuliza na kulainisha nywele za uso."}',
   1150, 28, '/media/kettle.jpg', 'approved'),

  ('30000000-0000-4000-8000-000000000069', '20000000-0000-4000-8000-000000000005', 'kids',
   '{"en":"Wooden Building Blocks","sw":"Vitalu vya Mbao"}',
   '{"en":"A colourful wooden block set for creative play and early learning.","sw":"Seti ya vitalu vya mbao vyenye rangi kwa kucheza na kujifunza mapema."}',
   1450, 26, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000070', '20000000-0000-4000-8000-000000000005', 'kids',
   '{"en":"School Uniform Shirt","sw":"Shati la Sare ya Shule"}',
   '{"en":"A durable everyday uniform shirt for school and activities.","sw":"Shati imara ya kila siku ya sare ya shule na shughuli."}',
   980, 34, '/media/shirt.jpg', 'approved'),

  ('30000000-0000-4000-8000-000000000071', '20000000-0000-4000-8000-000000000006', 'grocery',
   '{"en":"Fresh Tomato Basket","sw":"Kikapu cha Nyanya"}',
   '{"en":"A ready-to-cook basket of fresh tomatoes for family meals.","sw":"Kikapu cha nyanya safi tayari kupikwa kwa milo ya familia."}',
   350, 60, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000072', '20000000-0000-4000-8000-000000000006', 'grocery',
   '{"en":"Nutritious Uji Flour 1kg","sw":"Unga wa Uji 1kg"}',
   '{"en":"A 1 kilogram pack of nutritious millet and sorghum uji flour.","sw":"Pakiti ya kilo moja ya unga wa uji wa mtama na ulezi wenye virutubisho."}',
   290, 75, '/media/basket.jpg', 'approved')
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
