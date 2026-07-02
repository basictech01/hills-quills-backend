INSERT INTO authors (name, about, profession, profile_photo_url, email, password_hash, is_active)
VALUES
  ('Jane Doe', 'Environmental journalist focusing on Uttarakhand', 'Journalist', '/avatars/jane.jpg', 'jane@example.com', '$2a$10$ABC123fakeHashHereJane', TRUE),
  ('John Smith', 'Writes about Himalayan tourism and weather', 'Columnist', '/avatars/john.png', 'john@example.com', '$2a$10$ABC123fakeHashHereJohn', TRUE);


INSERT INTO admins (email, password_hash, role)
VALUES
  ( 'admin1@example.com', '$2a$10$ABC123fakeAdminHash1', 'super'),
  ( 'admin@example.com', '$2b$12$Iu4ALo5cBoT1KlbF2r3LYOxa1XMEduRzKsIlR0LgvgsWeHdyQzEqa', 'super'),
  ( 'editor1@example.com', '$2a$10$ABC123fakeAdminHash2', 'editor');




INSERT INTO articles (author_id, title, content, category, region, status, publish_date, image)
VALUES
  (1, 'Char Dham Yatra: Record Pilgrims in 2025', 'Full article body here...', 'culture', 'chamoli', 'approved', '2025-05-22 08:00:00', '/images/articles/char-dham-yatra.jpg'),
  (2, 'Heavy Rainfall Alert for Garhwal Region', 'Detailed weather update...', 'environment', 'dehradun', 'approved', '2025-05-22 14:30:00', '/images/articles/rainfall-garhwal.jpg');


INSERT INTO article_views(article_id, views)
VALUES
(1, 10),
(2, 10)


INSERT INTO tags (id, name) 
VALUES (1, 'chardham'),
(2, 'yatra2025'),
(3, 'rainfall'),
(4, 'garhwal');

insert into article_tags(article_id, tag_id)
values (1, 1),
(1, 2),
(2, 3),
(2, 4);


INSERT INTO web_stories (author_id, title, cover_image_url, status, region, category, rejection_reason)
VALUES
  (1, 'Eco Projects in the Hills', '/images/articles/char-dham-yatra.jpg' 'pending', 'chamoli', 'defence', null),
  (2, 'Wildlife Sanctuaries of Uttarakhand', '/images/articles/char-dham-yatra.jpg' 'draft', 'nainital', 'defence', null);


INSERT INTO web_stories_views(web_stories_id, views)
VALUES
(1, 10),
(2, 10)




INSERT INTO slides (web_story_id, image_url, caption, slide_order)
VALUES
  (1, '/stories/eco1.jpg', 'Starting the initiative', 1),
  (1, '/stories/eco2.jpg', 'Forest guards in action', 2),
  (2, '/stories/wild1.jpg', 'The lush Nainital forest', 1);


INSERT INTO ads (type, image_url, title, link_url, description)
VALUES
  ('horizontal', NULL, 'Google Ad Slot A', NULL, NULL),
  ('vertical', '/ads/sponsor1.jpg', 'Himalayan Travel Partner', 'https://himalaya-travel.com', 'Book Char Dham packages at great rates!'),
  ('square', '/ads/event1.jpg', 'Nainital Festival 2025', 'https://nainitalfest.com', 'Don’t miss the cultural events this June');
