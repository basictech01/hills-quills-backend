import { RowDataPacket } from "mysql2";

export const CREATE_ARTICLE_TABLE = `
CREATE TABLE articles (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  author_id      INT NOT NULL,
  title          text NOT NULL,
  content        LONGTEXT,
  category       VARCHAR(100) NOT NULL,
  region         VARCHAR(100),
  image          text,
  status         ENUM('draft','pending','approved','rejected') NOT NULL DEFAULT 'draft',
  rejection_reason TEXT,
  publish_date   DATETIME,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status (status),
  INDEX idx_category (category),
  INDEX idx_region (region),
  INDEX idx_publish_date (publish_date),
  FULLTEXT INDEX idx_search (title, content)
)`;

export const ARTICLE_TABLE = 'articles';

export const CREATE_ARTICLE_TAGS_TABLE = `
CREATE TABLE article_tags (
  article_id INT NOT NULL,
  tag_id     INT NOT NULL,
  PRIMARY KEY (article_id, tag_id),
  INDEX idx_tag (tag_id)
)`;
export const ARTICLE_TAGS_TABLE = 'article_tags';


export const CREATE_ARTICLE_VIEW_TABLE = `
CREATE TABLE article_views (
  article_id INT PRIMARY KEY,
  views BIGINT DEFAULT 0
);`

export const ARTICLE_VIEW_TABLE = 'article_views';

export interface ArticleView extends RowDataPacket {
  article_id: number;
  views: number;
}

export interface Article extends RowDataPacket {
  id: number;
  author_id: number;
  title: string;
  content: string;
  category: string;
  region: string;
  image: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  publish_date: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface ArticlePublishedView extends RowDataPacket {
  id: number;
  author_id: number;
  title: string;
  content: string;
  category: string;
  region: string;
  image: string;
  publish_date: Date;
  tags: string[];
  updated_at: Date;
}

export interface ArticleWithAuthor extends Article {
  author_name: string;
  author_email: string;
  author_profile_photo_url: string;
  author_about: string;
  author_profession: string;
}

export interface ArticlePublishedViewWithAuthor extends ArticlePublishedView {
  author_name: string;
  author_email: string;
  author_profile_photo_url?: string;
  author_about?: string;
  author_profession?: string;
}

