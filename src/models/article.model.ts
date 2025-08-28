import { RowDataPacket } from "mysql2";

export const CREATE_ARTICLE_TABLE = `
CREATE TABLE articles (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  author_id      INT NOT NULL,
  title          text NOT NULL,
  description    TEXT,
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

export interface Article extends RowDataPacket {
  id: number;
  author_id: number;
  title: string;
  description: string;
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
  description: string;
  content: string;
  category: string;
  region: string;
  image: string;
  publish_date: Date ;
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
  author_profile_photo_url: string;
  author_about: string;
  author_profession: string;
}

export interface ArticleFilters {
  status?: 'draft' | 'pending' | 'approved' | 'rejected';
  category?: string;
  region?: string;
  author_id?: number;
  is_top_news?: boolean;
  tags?: string[];
  page?: number;
  limit?: number;
  sortBy?: 'created_at' | 'updated_at' | 'publish_date' | 'views_count' | 'title';
  sortOrder?: 'ASC' | 'DESC';
  search?: string;
}

export interface TrendingParams {
  timeframe?: 'day' | 'week' | 'month';
  limit?: number;
  page?: number;
}

export interface ArticleTrending extends RowDataPacket, ArticleWithAuthor {
  trending_score?: number;
  views_per_hour?: number;
  hours_since_publish?: number;
  velocity_score?: number;
}

// Predefined categories for Uttarakhand tourism news
export enum ArticleCategory {
  Politics = "politics",
  Defence = "defence",
  Economy = "economy",
  Environment = "environment",
  Education = "education",
  Health = "health",
  Tourism = "tourism",
  Culture = "culture",
  Unknown = "unknown",
}

export function toArticleCategory(value: string): ArticleCategory  {
  const normalized = value.trim().toLowerCase();

  const mapping: Record<string, ArticleCategory> = {
    politics: ArticleCategory.Politics,
    defence: ArticleCategory.Defence,
    economy: ArticleCategory.Economy,
    environment: ArticleCategory.Environment,
    education: ArticleCategory.Education,
    health: ArticleCategory.Health,
    tourism: ArticleCategory.Tourism,
    culture: ArticleCategory.Culture,
  };

  if (normalized === '' || !Object.keys(mapping).includes(normalized)) {
    return ArticleCategory.Unknown;
  }

  return mapping[normalized];
}

export function toUttarakhandRegion(value: string): UttarakhandRegion {
  const normalized = value.trim().toLowerCase();

  const mapping: Record<string, UttarakhandRegion> = {
    almora: UttarakhandRegion.Almora,
    bageshwar: UttarakhandRegion.Bageshwar,
    chamoli: UttarakhandRegion.Chamoli,
    champawat: UttarakhandRegion.Champawat,
    dehradun: UttarakhandRegion.Dehradun,
    haridwar: UttarakhandRegion.Haridwar,
    nainital: UttarakhandRegion.Nainital,
    paurigarhwal: UttarakhandRegion.PauriGarhwal,
    pithoragarh: UttarakhandRegion.Pithoragarh,
    rudraprayag: UttarakhandRegion.Rudraprayag,
    tehrigarhwal: UttarakhandRegion.TehriGarhwal,
    udhamsinghnagar: UttarakhandRegion.UdhamSinghNagar,
    uttarkashi: UttarakhandRegion.Uttarkashi,
  };

  if (normalized === '' || !Object.keys(mapping).includes(normalized)) {
    return UttarakhandRegion.Unknown;
  }

  return mapping[normalized];
}

// Uttarakhand districts and regions
export enum UttarakhandRegion {
  Almora = "Almora",
  Bageshwar = "Bageshwar",
  Chamoli = "Chamoli",
  Champawat = "Champawat",
  Dehradun = "Dehradun",
  Haridwar = "Haridwar",
  Nainital = "Nainital",
  PauriGarhwal = "Pauri Garhwal",
  Pithoragarh = "Pithoragarh",
  Rudraprayag = "Rudraprayag",
  TehriGarhwal = "Tehri Garhwal",
  UdhamSinghNagar = "Udham Singh Nagar",
  Uttarkashi = "Uttarkashi",
  Unknown = "Unknown",
}

// Pagination helper
export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export function calculatePagination(page: number, limit: number, total: number): PaginationInfo {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1
  };
}