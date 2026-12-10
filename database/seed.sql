-- Sample data for Hunar by Faiza (optional). The seed.js script inserts these.
INSERT OR IGNORE INTO categories (id, name, description) VALUES
  (1, 'Handmade Jewelry', 'Beaded and wire jewelry'),
  (2, 'Home Decor', 'Macrame, candles and wall art'),
  (3, 'Knitting & Crochet', 'Cozy wearables and toys'),
  (4, 'Resin Art', 'Coasters, trays and keychains');

INSERT OR IGNORE INTO suppliers (id, name, phone, email, address) VALUES
  (1, 'Bead Bazaar', '0300-1112233', 'sales@beadbazaar.pk', 'Saddar, Karachi'),
  (2, 'Yarn House', '0321-4445566', 'info@yarnhouse.pk', 'Liberty, Lahore');

INSERT OR IGNORE INTO products (id, category_id, supplier_id, name, description, price, cost, stock, reorder_level, image_url) VALUES
  (1, 1, 1, 'Boho Beaded Necklace', 'Handmade glass bead necklace', 1500, 600, 12, 5, 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=600'),
  (2, 2, 2, 'Macrame Wall Hanging', 'Natural cotton macrame art', 2800, 1100, 4, 5, 'https://images.unsplash.com/photo-1615529182904-14819c35db37?w=600'),
  (3, 3, 2, 'Crochet Teddy Bear', 'Soft amigurumi teddy', 1900, 700, 9, 4, 'https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=600'),
  (4, 4, 1, 'Resin Coaster Set', 'Set of 4 ocean-themed coasters', 2200, 900, 15, 6, 'https://images.unsplash.com/photo-1602874801006-e26d3c3d4fd9?w=600');

INSERT OR IGNORE INTO workshops (id, title, instructor, description, workshop_date, duration_hours, seats, fee) VALUES
  (1, 'Beginner Macrame', 'Faiza Khan', 'Learn basic knots and make a plant hanger', '2025-09-12 15:00', 3, 12, 2500),
  (2, 'Resin Art Basics', 'Faiza Khan', 'Make your first resin coaster', '2025-09-20 14:00', 2.5, 8, 3000);