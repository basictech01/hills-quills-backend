import { RowDataPacket } from "mysql2";

export const CREATE_WEB_STORIES_TABLE = `
CREATE TABLE web_stories (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  author_id    INT NOT NULL,
  title        varchar(500) NOT NULL,
  cover_image_url text,
  status       ENUM('draft','pending','approved','rejected') NOT NULL DEFAULT 'draft',
  rejection_reason TEXT,
  region       VARCHAR(100),
  category     VARCHAR(100),
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)
`;

export const WEB_STORIES_TABLE = 'web_stories';
export interface WebStory extends RowDataPacket {
  id: number;
  author_id: number;
  title: string;
  cover_image_url: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  region: string ;
  rejection_reason: string | null;
  category: string;
  created_at: Date;
  updated_at: Date;
}


export const CREATE_SLIDES_TABLE = `
CREATE TABLE slides (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  web_story_id  INT NOT NULL,
  image_url     text NOT NULL,
  caption       varchar(500),
  slide_order   INT NOT NULL,
  duration      INT DEFAULT 5,
  UNIQUE KEY uniq_slide_order (web_story_id, slide_order)
)
`;

export const SLIDES_TABLE= 'slides';

export interface Slide extends RowDataPacket {
  id: number;
  web_story_id: number;
  image_url: string;
  caption: string | null;
  duration: number;
  slide_order: number;
}

export const CREATE_WEB_STORY_TAGS_TABLE = `
CREATE TABLE web_story_tags (
  web_story_id INT NOT NULL,
  tag_id     INT NOT NULL,
  PRIMARY KEY (web_story_id, tag_id),
  INDEX idx_tag (tag_id)
)`;
export const WEB_STORY_TAGS_TABLE = 'web_story_tags';

export interface WebStoryView {
  id: number;
  title: string;
  author_id: number;
  cover_image_url: string;
  region: string ;
  rejection_reason: string | null;
  category: string;
  updated_at: Date;
  slides: Slide[];
  tags: string[];
}

export const CREATE_WEB_STORY_VIEWS_TABLE = `
CREATE TABLE web_story_views (
  web_story_id INT PRIMARY KEY,
  views BIGINT DEFAULT 0
);`

export const WEB_STORY_VIEW_TABLE = 'web_story_views';

export interface WebStoryViews extends RowDataPacket {
  web_story_id: number;
  views: number;
}
