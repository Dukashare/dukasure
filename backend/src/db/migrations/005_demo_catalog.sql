-- Demo catalog for local preview and testing. These are database records so
-- every storefront surface exercises the same API, stock, and moderation paths.

INSERT INTO users (id, firebase_uid, email, display_name, role)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'demo-vendor-fashion', 'fashion.demo@dukasure.test', 'Demo Fashion Seller', 'vendor'),
  ('10000000-0000-4000-8000-000000000002', 'demo-vendor-electronics', 'electronics.demo@dukasure.test', 'Demo Electronics Seller', 'vendor'),
  ('10000000-0000-4000-8000-000000000003', 'demo-vendor-home', 'home.demo@dukasure.test', 'Demo Home Seller', 'vendor'),
  ('10000000-0000-4000-8000-000000000004', 'demo-vendor-beauty', 'beauty.demo@dukasure.test', 'Demo Beauty Seller', 'vendor'),
  ('10000000-0000-4000-8000-000000000005', 'demo-vendor-kids', 'kids.demo@dukasure.test', 'Demo Kids Seller', 'vendor'),
  ('10000000-0000-4000-8000-000000000006', 'demo-vendor-grocery', 'grocery.demo@dukasure.test', 'Demo Grocery Seller', 'vendor')
ON CONFLICT (id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  role = EXCLUDED.role,
  updated_at = now();

INSERT INTO vendors (id, owner_user_id, display_name, status, city, bio)
VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Nairobi Threads', 'verified', 'Nairobi', '{"en":"Demo fashion catalog for interface testing.","sw":"Katalogi ya onyesho ya mitindo kwa majaribio."}'::jsonb),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'BrightTech Kenya', 'verified', 'Nairobi', '{"en":"Demo electronics catalog for interface testing.","sw":"Katalogi ya onyesho ya vifaa vya elektroniki."}'::jsonb),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'Urban Home Co.', 'verified', 'Nairobi', '{"en":"Demo home and living catalog for interface testing.","sw":"Katalogi ya onyesho ya bidhaa za nyumbani."}'::jsonb),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'Glow Market', 'verified', 'Nairobi', '{"en":"Demo beauty catalog for interface testing.","sw":"Katalogi ya onyesho ya bidhaa za urembo."}'::jsonb),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000005', 'Little Joys', 'verified', 'Nairobi', '{"en":"Demo kids catalog for interface testing.","sw":"Katalogi ya onyesho ya bidhaa za watoto."}'::jsonb),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000006', 'Fresh Basket', 'verified', 'Nairobi', '{"en":"Demo grocery catalog for interface testing.","sw":"Katalogi ya onyesho ya mboga na vyakula."}'::jsonb)
ON CONFLICT (id) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  status = EXCLUDED.status,
  city = EXCLUDED.city,
  bio = EXCLUDED.bio,
  updated_at = now();

INSERT INTO products (id, vendor_id, category, name, description, price_kes, stock, image_url, status)
VALUES
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'fashion', '{"en":"Classic Cotton Shirt","sw":"Shati la Pamba"}', '{"en":"A comfortable everyday shirt. Demo listing.","sw":"Shati la kila siku lenye starehe. Orodha ya onyesho."}', 1850, 24, '/media/shirt.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'fashion', '{"en":"Everyday Denim Jacket","sw":"Jaketi ya Denim"}', '{"en":"A versatile denim layer. Demo listing.","sw":"Jaketi ya denim inayofaa. Orodha ya onyesho."}', 3200, 18, '/media/shirt.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', 'fashion', '{"en":"Linen Weekend Dress","sw":"Gauni la Linini"}', '{"en":"Light weekend dress. Demo listing.","sw":"Gauni jepesi la wikendi. Orodha ya onyesho."}', 2750, 16, '/media/shirt.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000001', 'fashion', '{"en":"Casual Canvas Sneakers","sw":"Viatu vya Canvas"}', '{"en":"Comfortable casual sneakers. Demo listing.","sw":"Viatu vya starehe vya kila siku. Orodha ya onyesho."}', 2400, 30, '/media/sneakers.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000001', 'fashion', '{"en":"Kitenge Print Scarf","sw":"Shali ya Kitenge"}', '{"en":"A colourful printed scarf. Demo listing.","sw":"Shali ya rangi ya kitenge. Orodha ya onyesho."}', 950, 40, '/media/shirt.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000001', 'fashion', '{"en":"Slim Chino Trousers","sw":"Suruali ya Chino"}', '{"en":"Smart everyday trousers. Demo listing.","sw":"Suruali nzuri ya kila siku. Orodha ya onyesho."}', 2100, 22, '/media/shirt.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000001', 'fashion', '{"en":"Lightweight Hooded Jacket","sw":"Jaketi Nyepesi"}', '{"en":"Light hooded jacket for cool evenings. Demo listing.","sw":"Jaketi nyepesi ya jioni baridi. Orodha ya onyesho."}', 2900, 14, '/media/shirt.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000001', 'fashion', '{"en":"Relaxed Cotton T-Shirt","sw":"Fulana ya Pamba"}', '{"en":"A soft relaxed cotton T-shirt. Demo listing.","sw":"Fulana laini ya pamba. Orodha ya onyesho."}', 1200, 35, '/media/shirt.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000001', 'fashion', '{"en":"Structured Tote Bag","sw":"Mfuko wa Kiganjani"}', '{"en":"A structured carry-all tote. Demo listing.","sw":"Mfuko uliojengwa kwa kubeba vitu. Orodha ya onyesho."}', 1650, 20, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000001', 'fashion', '{"en":"Classic Leather Belt","sw":"Mkanda wa Ngozi"}', '{"en":"A classic everyday belt. Demo listing.","sw":"Mkanda wa kawaida wa kila siku. Orodha ya onyesho."}', 1400, 25, '/media/shirt.jpg', 'approved'),

  ('30000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000002', 'electronics', '{"en":"Wireless Over-Ear Headphones","sw":"Vipokea sauti vya Wireless"}', '{"en":"Comfortable wireless listening. Demo listing.","sw":"Kusikiliza bila waya kwa starehe. Orodha ya onyesho."}', 4800, 20, '/media/headphones.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000002', 'electronics', '{"en":"Portable Bluetooth Speaker","sw":"Spika ya Bluetooth"}', '{"en":"Compact portable audio speaker. Demo listing.","sw":"Spika ndogo ya kusonga. Orodha ya onyesho."}', 3500, 28, '/media/speaker.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000002', 'electronics', '{"en":"Fast Charging Power Bank","sw":"Betri ya Kubeba"}', '{"en":"Portable fast-charging power bank. Demo listing.","sw":"Betri ya kubeba yenye chaji ya haraka. Orodha ya onyesho."}', 2200, 32, '/media/headphones.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000002', 'electronics', '{"en":"USB-C Charging Cable","sw":"Kebo ya USB-C"}', '{"en":"Durable USB-C charging cable. Demo listing.","sw":"Kebo ya USB-C inayodumu. Orodha ya onyesho."}', 650, 60, '/media/headphones.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000015', '20000000-0000-4000-8000-000000000002', 'electronics', '{"en":"Smart Fitness Watch","sw":"Saa ya Smart"}', '{"en":"Everyday fitness and activity watch. Demo listing.","sw":"Saa ya shughuli na mazoezi. Orodha ya onyesho."}', 5200, 17, '/media/headphones.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000016', '20000000-0000-4000-8000-000000000002', 'electronics', '{"en":"Compact Mechanical Keyboard","sw":"Kibodi ndogo"}', '{"en":"Compact desktop mechanical keyboard. Demo listing.","sw":"Kibodi ndogo ya kompyuta. Orodha ya onyesho."}', 4300, 15, '/media/speaker.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000017', '20000000-0000-4000-8000-000000000002', 'electronics', '{"en":"Wireless Computer Mouse","sw":"Panya isiyo na waya"}', '{"en":"Precise wireless desktop mouse. Demo listing.","sw":"Panya ya kompyuta isiyo na waya. Orodha ya onyesho."}', 1350, 38, '/media/speaker.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000018', '20000000-0000-4000-8000-000000000002', 'electronics', '{"en":"Webcam with Microphone","sw":"Kamera ya Kompyuta"}', '{"en":"HD webcam for calls and meetings. Demo listing.","sw":"Kamera ya HD kwa simu na mikutano. Orodha ya onyesho."}', 3900, 19, '/media/headphones.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000019', '20000000-0000-4000-8000-000000000002', 'electronics', '{"en":"Desk USB Charger","sw":"Chaja ya USB"}', '{"en":"Multi-port USB desktop charger. Demo listing.","sw":"Chaja ya USB yenye bandari nyingi. Orodha ya onyesho."}', 1800, 26, '/media/speaker.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000020', '20000000-0000-4000-8000-000000000002', 'electronics', '{"en":"Laptop Stand","sw":"Kishikilio cha Laptop"}', '{"en":"Adjustable laptop stand. Demo listing.","sw":"Kishikilio cha laptop kinachoweza kubadilishwa. Orodha ya onyesho."}', 2500, 21, '/media/speaker.svg', 'approved'),

  ('30000000-0000-4000-8000-000000000021', '20000000-0000-4000-8000-000000000003', 'home', '{"en":"Modern Table Lamp","sw":"Taa ya Meza"}', '{"en":"A warm modern table lamp. Demo listing.","sw":"Taa ya meza ya kisasa. Orodha ya onyesho."}', 2600, 18, '/media/lamp.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000022', '20000000-0000-4000-8000-000000000003', 'home', '{"en":"Electric Kettle","sw":"Jiko la Umeme"}', '{"en":"A compact electric kettle. Demo listing.","sw":"Jiko ndogo la umeme. Orodha ya onyesho."}', 2200, 24, '/media/kettle.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000023', '20000000-0000-4000-8000-000000000003', 'home', '{"en":"Decorative Serving Tray","sw":"Tray ya Kupambia"}', '{"en":"A reusable decorative serving tray. Demo listing.","sw":"Tray ya kupambia inayoweza kutumika tena. Orodha ya onyesho."}', 1800, 20, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000024', '20000000-0000-4000-8000-000000000003', 'home', '{"en":"Woven Storage Basket","sw":"Kikapu cha Kuhifadhi"}', '{"en":"A woven home storage basket. Demo listing.","sw":"Kikapu cha kuhifadhi nyumbani. Orodha ya onyesho."}', 1450, 27, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000025', '20000000-0000-4000-8000-000000000003', 'home', '{"en":"Cotton Cushion Cover","sw":"Kifuniko cha Mto"}', '{"en":"Soft cotton cushion cover. Demo listing.","sw":"Kifuniko laini cha pamba cha mto. Orodha ya onyesho."}', 800, 45, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000026', '20000000-0000-4000-8000-000000000003', 'home', '{"en":"Wall Clock","sw":"Saa ya Ukutani"}', '{"en":"Minimal wall clock. Demo listing.","sw":"Saa ya ukutani rahisi. Orodha ya onyesho."}', 1950, 16, '/media/lamp.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000027', '20000000-0000-4000-8000-000000000003', 'home', '{"en":"Ceramic Vase","sw":"Chombo cha Udongo"}', '{"en":"Decorative ceramic vase. Demo listing.","sw":"Chombo cha kupamba chenye udongo. Orodha ya onyesho."}', 2300, 12, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000028', '20000000-0000-4000-8000-000000000003', 'home', '{"en":"Bedside Storage Caddy","sw":"Sanduku la Meza"}', '{"en":"Compact bedside storage caddy. Demo listing.","sw":"Sanduku ndogo la karibu na kitanda. Orodha ya onyesho."}', 1250, 22, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000029', '20000000-0000-4000-8000-000000000003', 'home', '{"en":"Set of Dinner Plates","sw":"Sahani za Mlo"}', '{"en":"A set of everyday dinner plates. Demo listing.","sw":"Seti ya sahani za kila siku. Orodha ya onyesho."}', 3400, 14, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000030', '20000000-0000-4000-8000-000000000003', 'home', '{"en":"Wooden Desk Organizer","sw":"Organiza ya Dawati"}', '{"en":"Wooden organizer for desk essentials. Demo listing.","sw":"Organiza ya mbao ya vitu vya dawati. Orodha ya onyesho."}', 1550, 19, '/media/tray.svg', 'approved'),

  ('30000000-0000-4000-8000-000000000031', '20000000-0000-4000-8000-000000000004', 'beauty', '{"en":"Hydrating Face Cream","sw":"Krimu ya Nyuso"}', '{"en":"Daily hydrating face cream. Demo listing.","sw":"Krimu ya kunyunyizia uso kila siku. Orodha ya onyesho."}', 1850, 30, '/media/shirt.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000032', '20000000-0000-4000-8000-000000000004', 'beauty', '{"en":"Gentle Foaming Cleanser","sw":"Safi ya Uso"}', '{"en":"Gentle daily face cleanser. Demo listing.","sw":"Safi laini ya uso wa kila siku. Orodha ya onyesho."}', 1250, 35, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000033', '20000000-0000-4000-8000-000000000004', 'beauty', '{"en":"Nourishing Lip Balm","sw":"Balm ya Midomo"}', '{"en":"Moisturising lip balm. Demo listing.","sw":"Balm ya kulainisha midomo. Orodha ya onyesho."}', 550, 50, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000034', '20000000-0000-4000-8000-000000000004', 'beauty', '{"en":"Body Lotion","sw":"Losheni ya Mwili"}', '{"en":"Daily nourishing body lotion. Demo listing.","sw":"Losheni ya mwili ya kila siku. Orodha ya onyesho."}', 1400, 28, '/media/kettle.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000035', '20000000-0000-4000-8000-000000000004', 'beauty', '{"en":"Shea Butter Balm","sw":"Balm ya Shea"}', '{"en":"Multi-purpose shea butter balm. Demo listing.","sw":"Balm ya shea ya matumizi mengi. Orodha ya onyesho."}', 950, 42, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000036', '20000000-0000-4000-8000-000000000004', 'beauty', '{"en":"Mineral Sunscreen SPF 30","sw":"Kinga ya Jua SPF 30"}', '{"en":"Everyday mineral sunscreen. Demo listing.","sw":"Kinga ya jua ya kila siku. Orodha ya onyesho."}', 2100, 24, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000037', '20000000-0000-4000-8000-000000000004', 'beauty', '{"en":"Hair Conditioning Mask","sw":"Mask ya Nywele"}', '{"en":"Weekly conditioning hair mask. Demo listing.","sw":"Mask ya kunyesha nywele kila wiki. Orodha ya onyesho."}', 1700, 20, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000038', '20000000-0000-4000-8000-000000000004', 'beauty', '{"en":"Gentle Exfoliating Scrub","sw":"Scrub laini"}', '{"en":"Gentle exfoliating scrub. Demo listing.","sw":"Scrub laini ya ngozi. Orodha ya onyesho."}', 1550, 26, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000039', '20000000-0000-4000-8000-000000000004', 'beauty', '{"en":"Cotton Makeup Pads","sw":"Pedi za Vipodozi"}', '{"en":"Reusable cotton makeup pads. Demo listing.","sw":"Pedi za vipodozi zinazoweza kutumika tena. Orodha ya onyesho."}', 700, 55, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000040', '20000000-0000-4000-8000-000000000004', 'beauty', '{"en":"Travel Grooming Kit","sw":"Seti ya Kusafiri"}', '{"en":"A compact travel grooming kit. Demo listing.","sw":"Seti ndogo ya kusafiri. Orodha ya onyesho."}', 2300, 18, '/media/tray.svg', 'approved'),

  ('30000000-0000-4000-8000-000000000041', '20000000-0000-4000-8000-000000000005', 'kids', '{"en":"Kids Canvas Sneakers","sw":"Viatu vya Watoto"}', '{"en":"Light everyday kids sneakers. Demo listing.","sw":"Viatu vya watoto vya kila siku. Orodha ya onyesho."}', 1900, 28, '/media/sneakers.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000042', '20000000-0000-4000-8000-000000000005', 'kids', '{"en":"Colourful Cotton T-Shirt","sw":"Fulana ya Watoto"}', '{"en":"Bright cotton T-shirt for kids. Demo listing.","sw":"Fulana ya pamba yenye rangi kwa watoto. Orodha ya onyesho."}', 850, 40, '/media/shirt.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000043', '20000000-0000-4000-8000-000000000005', 'kids', '{"en":"Kids Lunch Box","sw":"Sanduku la Chakula"}', '{"en":"Compact lunch box for school. Demo listing.","sw":"Sanduku ndogo la chakula shuleni. Orodha ya onyesho."}', 1300, 32, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000044', '20000000-0000-4000-8000-000000000005', 'kids', '{"en":"Soft Storytelling Plush","sw":"Teddy laini"}', '{"en":"Soft plush toy for young children. Demo listing.","sw":"Teddy laini kwa watoto wadogo. Orodha ya onyesho."}', 1100, 25, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000045', '20000000-0000-4000-8000-000000000005', 'kids', '{"en":"Kids Water Bottle","sw":"Chupa ya Watoto"}', '{"en":"Reusable kids water bottle. Demo listing.","sw":"Chupa ya watoto inayoweza kutumika tena. Orodha ya onyesho."}', 950, 38, '/media/kettle.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000046', '20000000-0000-4000-8000-000000000005', 'kids', '{"en":"Colouring Activity Set","sw":"Seti ya Kuchorea"}', '{"en":"Simple colouring and drawing set. Demo listing.","sw":"Seti rahisi ya kuchorea na kuchora. Orodha ya onyesho."}', 650, 45, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000047', '20000000-0000-4000-8000-000000000005', 'kids', '{"en":"Wooden Puzzle","sw":"Puzzle ya Mbao"}', '{"en":"Wooden shape puzzle for children. Demo listing.","sw":"Puzzle ya maumbo kwa watoto. Orodha ya onyesho."}', 1200, 22, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000048', '20000000-0000-4000-8000-000000000005', 'kids', '{"en":"Kids Rain Boots","sw":"Buti za Mvua"}', '{"en":"Waterproof boots for rainy days. Demo listing.","sw":"Buti za mvua za kuzuia maji. Orodha ya onyesho."}', 2200, 16, '/media/sneakers.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000049', '20000000-0000-4000-8000-000000000005', 'kids', '{"en":"School Backpack","sw":"Mfuko wa Shule"}', '{"en":"Compact school backpack. Demo listing.","sw":"Mfuko mdogo wa shule. Orodha ya onyesho."}', 1750, 20, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000050', '20000000-0000-4000-8000-000000000005', 'kids', '{"en":"Pair of Kids Socks","sw":"Soksi za Watoto"}', '{"en":"Soft cotton socks for kids. Demo listing.","sw":"Soksi laini za pamba kwa watoto. Orodha ya onyesho."}', 500, 60, '/media/shirt.jpg', 'approved'),

  ('30000000-0000-4000-8000-000000000051', '20000000-0000-4000-8000-000000000006', 'grocery', '{"en":"Fresh Basket Bundle","sw":"Kikapu cha Matunda"}', '{"en":"A mixed fresh produce basket. Demo listing.","sw":"Kikapu cha matunda na mboga. Orodha ya onyesho."}', 1600, 20, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000052', '20000000-0000-4000-8000-000000000006', 'grocery', '{"en":"Premium Rice 2kg","sw":"Mchele 2kg"}', '{"en":"A 2 kilogram pack of rice. Demo listing.","sw":"Pakiti ya kilo mbili za mchele. Orodha ya onyesho."}', 420, 80, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000053', '20000000-0000-4000-8000-000000000006', 'grocery', '{"en":"Whole Wheat Flour 2kg","sw":"Unga wa Ngano 2kg"}', '{"en":"A 2 kilogram pack of whole wheat flour. Demo listing.","sw":"Pakiti ya kilo mbili za unga wa ngano. Orodha ya onyesho."}', 380, 70, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000054', '20000000-0000-4000-8000-000000000006', 'grocery', '{"en":"Cooking Oil 2L","sw":"Mafuta ya Kupikia 2L"}', '{"en":"A 2 litre cooking oil bottle. Demo listing.","sw":"Chupa ya lita mbili ya mafuta ya kupikia. Orodha ya onyesho."}', 780, 55, '/media/kettle.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000055', '20000000-0000-4000-8000-000000000006', 'grocery', '{"en":"Dry Beans 1kg","sw":"Maharage 1kg"}', '{"en":"A 1 kilogram pack of dry beans. Demo listing.","sw":"Pakiti ya kilo moja ya maharage. Orodha ya onyesho."}', 260, 90, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000056', '20000000-0000-4000-8000-000000000006', 'grocery', '{"en":"Green Tea Pack","sw":"Chai ya Majani"}', '{"en":"A pack of green tea. Demo listing.","sw":"Pakiti ya chai ya majani. Orodha ya onyesho."}', 320, 65, '/media/kettle.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000057', '20000000-0000-4000-8000-000000000006', 'grocery', '{"en":"Breakfast Cereal","sw":"Chakula cha Asubuhi"}', '{"en":"A box of breakfast cereal. Demo listing.","sw":"Kasha la nafaka ya asubuhi. Orodha ya onyesho."}', 550, 48, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000058', '20000000-0000-4000-8000-000000000006', 'grocery', '{"en":"Honey Jar","sw":"Chupa ya Asali"}', '{"en":"A jar of natural honey. Demo listing.","sw":"Chupa ya asali asilia. Orodha ya onyesho."}', 900, 34, '/media/tray.svg', 'approved'),
  ('30000000-0000-4000-8000-000000000059', '20000000-0000-4000-8000-000000000006', 'grocery', '{"en":"Mixed Nuts 500g","sw":"Karanga Mseto 500g"}', '{"en":"A 500 gram pack of mixed nuts. Demo listing.","sw":"Pakiti ya gramu 500 za karanga mseto. Orodha ya onyesho."}', 650, 44, '/media/basket.jpg', 'approved'),
  ('30000000-0000-4000-8000-000000000060', '20000000-0000-4000-8000-000000000006', 'grocery', '{"en":"Instant Oatmeal Pack","sw":"Oatmeal ya Haraka"}', '{"en":"A pack of instant oatmeal. Demo listing.","sw":"Pakiti ya oatmeal ya haraka. Orodha ya onyesho."}', 480, 50, '/media/basket.jpg', 'approved')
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
