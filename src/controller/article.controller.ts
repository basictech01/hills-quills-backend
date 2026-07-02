import { ERRORS, RequestError } from '../utils/error.ts';
import { 
  Article,
  ArticleWithAuthor,
} from '../models/article.model.ts';
import { ArticleRepository } from '@repositories/article.repository.ts';
import { err, ok, Result } from 'neverthrow';
import { AuthorRepository } from '@repositories/author.repository.ts';
import { Category, toCategory } from '../types/category.ts';
import { Region, toRegion } from '../types/region.ts';
import { Status, toStatus } from '../types/status.ts';
import { Paginated } from '../types/pagination.ts';


export const getLatestApprovedArticles = async (cursor: number, limit: number): Promise<Result<Paginated<Article>, RequestError>> => {
  const result = await ArticleRepository.getApprovedArticles(cursor, limit);

  if(result.isErr()) {
    return err(result.error);
  }
    

  let hasNext = false;

  if(result.value.length === limit) {
      hasNext = true;
  }

  const nextCursor = result.value.length > 0 ? result.value[result.value.length - 1].id : 0;
  return ok({
      data: result.value,
      pagination: {
          hasNext,
          nextCursor,
      }
  });
}

export const searchApprovedArticles = async (cursor: number, limit: number, search: string): Promise<Result<Article[], RequestError>> => {
  const result = await ArticleRepository.searchApprovedArticles(cursor, limit, search);
  return result;
}

export const getApprovedArticlesByCategory = async (category: string, cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const Category = toCategory(category);
  if(Category.isErr()) {
    return err(Category.error);
  }
  const result = await ArticleRepository.getApprovedArticlesByCategory(Category.value, cursor, limit);
  return result;
}

export const getApprovedArticlesByRegion = async (region: string, cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const articleRegion = toRegion(region);

  if(articleRegion.isErr()) {
    return err(articleRegion.error);
  }
  const result = await ArticleRepository.getApprovedArticlesByRegion(articleRegion.value, cursor, limit);
  return result;
}

export const getApprovedArticlesByTag = async (tag: string, cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const result = await ArticleRepository.getApprovedArticlesByTag(tag, cursor, limit);
  return result;
}

export const getApprovedForEachRegion = async (): Promise<Result<Article[], RequestError>> => {
  const result = await ArticleRepository.getApprovedArticlesFromEachRegion();
  return result;
}

export const getApprovedArticleById = async (id: number): Promise<Result<ArticleWithAuthor, RequestError>> => {
  const result = await ArticleRepository.getApprovedArticleByID(id);
  if (result.isErr()) {
    return err(result.error);
  }
  // Ignoring the error here
  await ArticleRepository.incrementViewCount(id);
  const author = await AuthorRepository.getAuthorById(result.value.author_id);
  if (author.isErr()) {
    return err(author.error);
  }
  const tags = await ArticleRepository.getArticleTags(result.value.id);
  if (tags.isErr()) {
    return err(tags.error);
  }
  const articleWithAuthor: ArticleWithAuthor = {
    ...result.value,
    author_name: author.value.name,
    author_email: author.value.email,
    author_profile_photo_url: author.value.profile_photo_url,
    author_about: author.value.about,
    author_profession: author.value.profession,
    tags: tags.value.map(tag => tag.name),
  };
  return ok(articleWithAuthor);
}


export const getArticleByID = async (id: number): Promise<Result<ArticleWithAuthor, RequestError>> => {
  const result = await ArticleRepository.getArticleByID(id);
  if (result.isErr()) {
    return err(result.error);
  }
  const author = await AuthorRepository.getAuthorById(result.value.author_id);
  if (author.isErr()) {
    return err(author.error);
  }
  const tags = await ArticleRepository.getArticleTags(result.value.id);
  if (tags.isErr()) {
    return err(tags.error);
  }
  const articleWithAuthor: ArticleWithAuthor = {
    ...result.value,
    author_name: author.value.name,
    author_email: author.value.email,
    author_profile_photo_url: author.value.profile_photo_url!,
    author_about: author.value.about!,
    author_profession: author.value.profession!,
    tags: tags.value.map(tag => tag.name),
  };
  return ok(articleWithAuthor);
}

export const getArticles = async (cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const result = await ArticleRepository.getArticles(cursor, limit);
  return result;
}

export const getPendingArticles = async (cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const result = await ArticleRepository.getPendingArticles(cursor, limit);
  return result;
}

export const createArticle = async (authorId: number, title: string, content: string, category: string, region: Region, image: string, tags: string[], status: string): Promise<Result<Article, RequestError>> => {
  const articleCategory = toCategory(category);
  if(articleCategory.isErr()) {
    return err(articleCategory.error);
  }

  const articleStatus = toStatus(status);
  if(articleStatus.isErr()) {
    return err(articleStatus.error);
  }

  const article = await ArticleRepository.create(authorId, title, content, articleCategory.value, region, image, articleStatus.value)
  if(article.isErr()) {
    return err(article.error);
  }

  if(tags.length > 0) {
    const tagsResult = await ArticleRepository.addTagsToArticle(article.value.id, tags);
    if(tagsResult.isErr()) {
      return err(tagsResult.error);
    }
  }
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

export const updateArticle = async (id: number, authorId: number, is_admin: boolean, title?: string, content?: string, category?: string, region?: string, image?: string, tags?: string[]): Promise<Result<Article, RequestError>> => {
  const article = await ArticleRepository.findById(id);
  if(article.isErr()) {
    return err(article.error);
  }

  if(article.value.author_id !== authorId && !is_admin) {
    return err(ERRORS.FORBIDDEN);
  }
  
  var articleCategory: Category | undefined = undefined;
  if(category) {
    const cat = toCategory(category);
    if(cat.isErr()) {
      return err(cat.error);
    }
    articleCategory = cat.value;
  }

  var articleRegion: Region | undefined = undefined;
  if(region) {
    const reg = toRegion(region);
    if(reg.isErr()) {
      return err(reg.error);
    }
    articleRegion = reg.value;
  }

  
  return await ArticleRepository.update(id, title, content, articleCategory, articleRegion, image, tags);
}

export const updateArticleStatus = async (id: number, status: Status, rejectionReason?: string): Promise<Result<Article, RequestError>> => {

  const article = await ArticleRepository.findById(id);
  if(article.isErr()) {
    return err(article.error);
  }
  if(status === Status.Rejected && (!rejectionReason || rejectionReason.trim() === '')) {
    return err(ERRORS.REJECTION_REASON_REQUIRED);
  }
  if(status === Status.Rejected) {
    return await ArticleRepository.updateStatusWithReason(id, status, rejectionReason);
  } else {
    return await ArticleRepository.updateStatusWithReason(id, status);
  }
}


export const getTagsForArticle = async (id: number): Promise<Result<string[], RequestError>> => {
  const tags = await ArticleRepository.getArticleTags(id);
  if(tags.isErr()) {
    return err(tags.error);
  }
  return ok(tags.value.map(tag => tag.name));
}


export const getApprovedTopArticles = async (cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const result = await ArticleRepository.getTopApprovedArticles(cursor, limit);
  return result;
}

export const getApprovedGarhwalArticles = async (cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const regions = [Region.PauriGarhwal, Region.TehriGarhwal, Region.Dehradun, Region.Haridwar, Region.Chamoli, Region.Rudraprayag, Region.Uttarkashi];
  const result = await ArticleRepository.getApprovedArticlesForRegions(regions, cursor, limit);
  return result;
}

export const getApprovedKumaonArticles = async (cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const regions = [Region.Almora, Region.Bageshwar, Region.Champawat, Region.Nainital, Region.Pithoragarh, Region.UdhamSinghNagar];
  const result = await ArticleRepository.getApprovedArticlesForRegions(regions, cursor, limit);
  return result;
}

// Wrapper functions for backward compatibility with tests
export const getApprovedArticles = async (cursor: number, limit: number): Promise<Result<Article[], RequestError>> => {
  const result = await ArticleRepository.getApprovedArticles(cursor, limit);
  return result;
}

// Legacy createArticle function for backward compatibility (without description, tags, status)
export const createArticleLegacy = async (authorId: number, title: string, description: string, content: string, category: string, region: string, image: string): Promise<Result<Article, RequestError>> => {
  const articleCategory = toCategory(category);
  if(articleCategory.isErr()) {
    return err(articleCategory.error);
  }

  const articleRegion = toRegion(region);
  if(articleRegion.isErr()) {
    return err(articleRegion.error);
  }

  const article = await ArticleRepository.create(authorId, title, content, articleCategory.value, articleRegion.value, image, Status.Pending)
  return article;
}

// Legacy updateArticle function for backward compatibility
export const updateArticleLegacy = async (id: number, authorId: number, title?: string, description?: string, content?: string, category?: string, region?: string, image?: string): Promise<Result<Article, RequestError>> => {
  const article = await ArticleRepository.findById(id);
  if(article.isErr()) {
    return err(article.error);
  }

  if(article.value.author_id !== authorId) {
    return err(ERRORS.FORBIDDEN);
  }
  
  var articleCategory: Category | undefined = undefined;
  if(category) {
    const cat = toCategory(category);
    if(cat.isErr()) {
      return err(cat.error);
    }
    articleCategory = cat.value;
  }

  var articleRegion: Region | undefined = undefined;
  if(region) {
    const reg = toRegion(region);
    if(reg.isErr()) {
      return err(reg.error);
    }
    articleRegion = reg.value;
  }

  return await ArticleRepository.update(id, title, content, articleCategory, articleRegion, image);
}





