import { ERRORS, RequestError } from '../utils/error.ts';
import { 
  ArticlePublishedView,
  toArticleCategory,
  ArticleCategory,
  UttarakhandRegion,
  toUttarakhandRegion,
  Article
} from '../models/article.model.ts';
import { ArticleRepository } from '@repositories/article.repository.ts';
import { err, Result } from 'neverthrow';



export const getApprovedArticles = async (cursor: number, limit: number): Promise<Result<ArticlePublishedView[], RequestError>> => {
  const result = await ArticleRepository.getApprovedArticles(cursor, limit);
  return result;
}

export const searchApprovedArticles = async (cursor: number, limit: number, search: string): Promise<Result<ArticlePublishedView[], RequestError>> => {
  const result = await ArticleRepository.searchApprovedArticles(cursor, limit, search);
  return result;
}

export const getApprovedArticlesByCategory = async (category: string, cursor: number, limit: number): Promise<Result<ArticlePublishedView[], RequestError>> => {
  const articleCategory = toArticleCategory(category);
  if(articleCategory === ArticleCategory.Unknown) {
    return err(ERRORS.INVALID_CATEGORY);
  }
  const result = await ArticleRepository.getApprovedArticlesByCategory(articleCategory, cursor, limit);
  return result;
}

export const getApprovedArticlesByRegion = async (region: string, cursor: number, limit: number): Promise<Result<ArticlePublishedView[], RequestError>> => {
  const articleRegion = toUttarakhandRegion(region);

  if(articleRegion === UttarakhandRegion.Unknown) {
    return err(ERRORS.INVALID_REGION);
  }
  const result = await ArticleRepository.getApprovedArticlesByRegion(articleRegion, cursor, limit);
  return result;
}

export const getApprovedArticleById = async (id: number): Promise<Result<ArticlePublishedView, RequestError>> => {
  const result = await ArticleRepository.getApprovedArticleByID(id);
  return result;
}

export const getArticles = async (cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const result = await ArticleRepository.getArticles(cursor, limit);
  return result;
}

export const getPendingArticles = async (cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const result = await ArticleRepository.getPendingArticles(cursor, limit);
  return result;
}

export const createArticle = async (authorId: number, title: string, description: string, content: string, category: string, region: string, image: string  ): Promise<Result<Article, RequestError>> => {
  const articleCategory = toArticleCategory(category);
  if(articleCategory === ArticleCategory.Unknown) {
    return err(ERRORS.INVALID_CATEGORY);
  }
  const articleRegion = toUttarakhandRegion(region);

  if(articleRegion === UttarakhandRegion.Unknown) {
    return err(ERRORS.INVALID_REGION);
  }

  const article = await ArticleRepository.create(authorId, title, description, content, articleCategory, articleRegion, image)
  return article;
}

export const approveArticle = async (id: number): Promise<Result<Article, RequestError>> => {
  const result = await ArticleRepository.approveArticle(id);
  return result;
}

export const rejectArticle = async (id: number, rejectionReason?: string): Promise<Result<Article, RequestError>> => {
  const result = await ArticleRepository.updateStatusWithReason(id, 'rejected', rejectionReason);
  return result;
}

export const deleteArticle = async (id: number): Promise<Result<Article, RequestError>> => {
  const result = await ArticleRepository.delete(id);
  return result;
}

export const updateArticle = async (id: number, authorId: number, title?: string, description?: string, content?: string, category?: string, region?: string, image?: string): Promise<Result<Article, RequestError>> => {
  const article = await ArticleRepository.findById(id);
  if(article.isErr()) {
    return err(article.error);
  }

  if(article.value.author_id !== authorId) {
    return err(ERRORS.FORBIDDEN);
  }
  const articleCategory: ArticleCategory | undefined = category ? toArticleCategory(category) : undefined;
  if(articleCategory === ArticleCategory.Unknown) {
    return err(ERRORS.INVALID_CATEGORY);
  }

  const articleRegion: UttarakhandRegion | undefined = region ? toUttarakhandRegion(region) : undefined;
  if(articleRegion === UttarakhandRegion.Unknown) {
    return err(ERRORS.INVALID_REGION);
  }
  return await ArticleRepository.update(id, title, description, content, articleCategory, articleRegion, image);
}





