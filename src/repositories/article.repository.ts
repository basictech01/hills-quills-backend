import { RowDataPacket, OkPacket, ResultSetHeader } from 'mysql2';
import { db } from '../database/db.ts';
import { Article } from '../models/article.model.ts';
import { Tag } from '../models/tag.model.ts';
import { ERRORS, RequestError } from '../utils/error.ts';
import { err, ok, Result } from 'neverthrow';
import createLogger from '../utils/logger.ts';
import { Category } from '../types/category.ts';
import { Region } from '../types/region.ts';
import { Status } from '../types/status.ts';

const logger = createLogger('@article.repository');

export interface IArticleRepository {
    create(
        authorId: number,
        title: string,
        content: string,
        category: Category,
        region: Region,
        image: string,
        status: Status
    ): Promise<Result<Article, RequestError>>;
    findById(id: number): Promise<Result<Article, RequestError>>;
    update(
        id: number,
        title?: string,
        content?: string,
        category?: Category,
        region?: Region,
        image?: string,
        tags?: string[]
    ): Promise<Result<Article, RequestError>>;
    delete(id: number): Promise<Result<Article, RequestError>>;
    approveArticle(id: number): Promise<Result<Article, RequestError>>;
    addTagsToArticle(articleId: number, tags: string[]): Promise<Result<Tag[], RequestError>>;
    updateStatusWithReason(
        id: number,
        status: string,
        reason?: string,
        publishDate?: Date
    ): Promise<Result<Article, RequestError>>;
    checkArticlesExist(ids: number): Promise<Result<boolean, RequestError>>;
    getApprovedArticleByID(id: number): Promise<Result<Article, RequestError>>;
    getApprovedArticles(cursor: number, limit: number): Promise<Result<Article[], RequestError>>;
    getApprovedArticlesByCategory(
        category: Category,
        cursor: number,
        limit: number
    ): Promise<Result<Article[], RequestError>>;
    getApprovedArticlesByRegion(
        region: Region,
        cursor: number,
        limit: number
    ): Promise<Result<Article[], RequestError>>;
    getApprovedArticlesFromEachRegion(): Promise<Result<Article[], RequestError>>;
    getApprovedArticlesRandomly(limit: number): Promise<Result<Article[], RequestError>>;
    searchApprovedArticles(
        cursor: number,
        limit: number,
        search: string
    ): Promise<Result<Article[], RequestError>>;
}

type ArticleCount = RowDataPacket & {
    count: number;
};

export class ArticleRepositoryImpl implements IArticleRepository {
    async create(
        authorId: number,
        title: string,
        content: string,
        category: Category,
        region: Region,
        image: string,
        status: Status
    ): Promise<Result<Article, RequestError>> {
        try {
            const [result] = await db.query<ResultSetHeader>(
                `INSERT INTO articles (author_id, title, content, category, region, image, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [authorId, title, content, category, region, image, status]
            );

            return await this.findById(result.insertId);
        } catch (error) {
            logger.error('Error creating article', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async findById(id: number): Promise<Result<Article, RequestError>> {
        try {
            const [result] = await db.query<Article[]>(`SELECT * FROM articles WHERE id = ?`, [id]);
            if (result.length === 0) {
                return err(ERRORS.ARTICLE_NOT_FOUND);
            }
            return ok(result[0]);
        } catch (error) {
            logger.error('Error finding article by id', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getArticles(cursor: number, limit: number): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT id, author_id, title, content, category, region, image, status, rejection_reason, publish_date, created_at, updated_at FROM articles WHERE id < ? ORDER BY id DESC LIMIT ?`,
                [cursor, limit]
            );
            return ok(result);
        } catch (error) {
            logger.error('Error getting articles', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getPendingArticles(
        cursor: number,
        limit: number
    ): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT id, author_id, title, content, category, region, image, status, rejection_reason, publish_date FROM articles WHERE status = 'pending' AND id < ? ORDER BY id DESC LIMIT ?`,
                [cursor, limit]
            );
            return ok(result);
        } catch (error) {
            logger.error('Error getting pending articles', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async update(
        id: number,
        title?: string,
        content?: string,
        category?: Category,
        region?: Region,
        image?: string,
        tags?: string[]
    ): Promise<Result<Article, RequestError>> {
        try {
            const values = [];
            const updates: string[] = [];
            if (title) {
                updates.push('title = ?');
                values.push(title);
            }
            if (content) {
                updates.push('content = ?');
                values.push(content);
            }
            if (category) {
                updates.push('category = ?');
                values.push(category);
            }
            if (region) {
                updates.push('region = ?');
                values.push(region);
            }
            if (image) {
                updates.push('image = ?');
                values.push(image);
            }
            if (tags) {
                const tagUpdateResult = await this.updateTagsForArticle(id, tags);
                if (tagUpdateResult.isErr()) {
                    return err(tagUpdateResult.error);
                }
                if (updates.length === 0) {
                    return await this.findById(id);
                }
            }
            if (updates.length !== 0) {
                values.push(id);
                const [result] = await db.query<ResultSetHeader>(
                    `UPDATE articles SET ${updates.join(', ')} WHERE id = ?`,
                    values
                );
            }
            return await this.findById(id);
        } catch (error) {
            logger.error('Error updating article', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async updateTagsForArticle(
        articleId: number,
        tags: string[]
    ): Promise<Result<Tag[], RequestError>> {
        try {
            // First, delete existing tags for the article
            await db.query<ResultSetHeader>(`DELETE FROM article_tags WHERE article_id = ?`, [
                articleId,
            ]);
            // Now, add the new tags
            return await this.addTagsToArticle(articleId, tags);
        } catch (error) {
            logger.error('Error updating tags for article', error);
            return err(ERRORS.ERROR_UPDATING_TAGS);
        }
    }

    async delete(id: number): Promise<Result<Article, RequestError>> {
        try {
            // Get the article before deleting it
            const articleResult = await this.findById(id);
            if (articleResult.isErr()) {
                return articleResult;
            }

            const [result] = await db.query<ResultSetHeader>(`DELETE FROM articles WHERE id = ?`, [
                id,
            ]);

            return ok(articleResult.value);
        } catch (error) {
            logger.error('Error approving article', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async approveArticle(id: number): Promise<Result<Article, RequestError>> {
        try {
            const [result] = await db.query<ResultSetHeader>(
                `UPDATE articles SET status = 'approved', publish_date = NOW() WHERE id = ?`,
                [id]
            );
            return await this.findById(id);
        } catch (error) {
            logger.error('Error updating article status with reason', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getTagByTag(tag: string): Promise<Result<Tag, RequestError>> {
        try {
            const [result] = await db.query<Tag[]>(`SELECT * FROM tags WHERE name = ?`, [tag]);
            if (result.length === 0) {
                return err(ERRORS.TAG_NOT_FOUND);
            }
            return ok(result[0]);
        } catch (error) {
            logger.error('Error finding tag by id', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getArticleTags(articleId: number): Promise<Result<Tag[], RequestError>> {
        try {
            const [result] = await db.query<Tag[]>(
                `SELECT t.id, t.name FROM tags t
                 JOIN article_tags at ON t.id = at.tag_id
                 WHERE at.article_id = ?`,
                [articleId]
            );
            return ok(result);
        } catch (error) {
            logger.error('Error getting tags for article', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async addTagsToArticle(
        articleId: number,
        tags: string[]
    ): Promise<Result<Tag[], RequestError>> {
        try {
            if (tags.length === 0) {
                return ok([]);
            }
            const tagRows: Tag[] = [];
            for (const tag of tags) {
                // Insert tag if not exists
                const result = await db.query<ResultSetHeader>(
                    `INSERT IGNORE INTO tags (name) VALUES (?)`,
                    [tag]
                );
                const tagRow = await this.getTagByTag(tag);
                if (tagRow.isErr()) {
                    return err(tagRow.error);
                }
                tagRows.push(tagRow.value);
            }
            // Now insert into article_tags
            for (const tagRow of tagRows) {
                const result = await db.query<ResultSetHeader>(
                    `INSERT IGNORE INTO article_tags (article_id, tag_id) VALUES (?, ?)`,
                    [articleId, tagRow.id]
                );
            }
            return ok(tagRows);
        } catch (error) {
            logger.error('Error adding tags to article', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async updateStatusWithReason(
        id: number,
        status: string,
        reason?: string,
        publishDate?: Date
    ): Promise<Result<Article, RequestError>> {
        try {
            const [result] = await db.query<ResultSetHeader>(
                `UPDATE articles SET status = ?, rejection_reason = ?, publish_date = ? WHERE id = ?`,
                [status, reason, publishDate, id]
            );
            return await this.findById(id);
        } catch (error) {
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async checkArticlesExist(ids: number): Promise<Result<boolean, RequestError>> {
        try {
            const [result] = await db.query<ArticleCount[]>(
                `SELECT COUNT(*) as count FROM articles WHERE id = ?`,
                [ids]
            );
            return ok(result[0].count > 0);
        } catch (error) {
            logger.error('Error getting approved article by ID', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticleByID(id: number): Promise<Result<Article, RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT id, author_id, title, content, category, region, image, publish_date, updated_at, rejection_reason, created_at, status FROM articles WHERE id = ? AND status = 'approved'`,
                [id]
            );
            if (result.length === 0) {
                return err(ERRORS.ARTICLE_NOT_FOUND);
            }
            return ok(result[0]);
        } catch (error) {
            logger.error('Error getting approved articles', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getArticleByID(id: number): Promise<Result<Article, RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT id, author_id, title, content, category, region, image, publish_date, updated_at, rejection_reason, created_at, status FROM articles WHERE id = ?`,
                [id]
            );
            if (result.length === 0) {
                return err(ERRORS.ARTICLE_NOT_FOUND);
            }
            return ok(result[0]);
        } catch (error) {
            logger.error('Error getting approved articles', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticles(
        cursor: number,
        limit: number
    ): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT id, author_id, title, content, category, region, image, publish_date, updated_at, rejection_reason, created_at, status FROM articles WHERE status = 'approved' and id < ? ORDER BY id DESC LIMIT ?`,
                [cursor, limit]
            );
            return ok(result);
        } catch (error) {
            logger.error('Error getting approved articles', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticlesByCategory(
        category: Category,
        cursor: number,
        limit: number
    ): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT id, author_id, title, content, category, region, image, publish_date, updated_at, rejection_reason, created_at, status FROM articles WHERE status = 'approved' AND category = ? AND id < ? ORDER BY id DESC LIMIT ?`,
                [category, cursor, limit]
            );
            return ok(result);
        } catch (error) {
            console.log(error);
            logger.error('Error getting approved articles by category', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticlesByRegion(
        region: Region,
        cursor: number,
        limit: number
    ): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT id, author_id, title, content, category, region, image, publish_date, updated_at, rejection_reason, created_at, status FROM articles WHERE status = 'approved' AND region = ? AND id < ? ORDER BY id DESC LIMIT ?`,
                [region, cursor, limit]
            );
            return ok(result);
        } catch (error) {
            logger.error('Error getting approved articles by region', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticlesFromEachRegion(): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<
                Article[]
            >(`SELECT a.id, a.author_id, a.title, a.content, a.rejection_reason,
                a.category, a.region, a.image, a.publish_date, a.updated_at, a.created_at, a.status
            FROM articles a
            JOIN (
                SELECT region, MAX(id) AS max_id
                FROM articles
                WHERE region IS NOT NULL AND status = 'approved'
                GROUP BY region
            ) b
            ON a.region = b.region AND a.id = b.max_id`);
            return ok(result);
        } catch (error) {
            logger.error('Error getting approved articles from each region', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticlesRandomly(limit: number): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT id, author_id, title, content, category, region, image, publish_date, updated_at, rejection_reason, created_at, status FROM articles WHERE status = 'approved' ORDER BY RAND() LIMIT ?`,
                [limit]
            );
            return ok(result);
        } catch (error) {
            logger.error('Error getting approved articles randomly', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async searchApprovedArticles(
        cursor: number,
        limit: number,
        search: string
    ): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT id, author_id, title, content, category, region, image, publish_date, updated_at, rejection_reason, created_at, status FROM articles WHERE status = 'approved' AND (title LIKE ? OR content LIKE ?) AND id < ? ORDER BY id DESC LIMIT ?`,
                [`%${search}%`, `%${search}%`, cursor, limit]
            );
            return ok(result);
        } catch (error) {
            logger.error('Error searching approved articles', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async incrementViewCount(id: number): Promise<Result<void, RequestError>> {
        try {
            const [result] = await db.query<ResultSetHeader>(
                `INSERT INTO article_views (article_id, views) VALUES (?, 1) ON DUPLICATE KEY UPDATE views = views + 1`,
                [id]
            );
            return ok(undefined);
        } catch (error) {
            logger.error('Error incrementing view count', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getTopApprovedArticles(
        cursor: number,
        limit: number
    ): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT a.id, a.author_id, a.title, a.content, a.category, a.region, a.image, a.status, a.rejection_reason, a.publish_date, a.created_at, a.updated_at
            FROM articles a
            JOIN article_views av ON a.id = av.article_id
            WHERE a.status = 'approved' AND a.id < ?
            ORDER BY av.views DESC
            LIMIT ?`,
                [cursor, limit]
            );
            return ok(result);
        } catch (error) {
            logger.error('Error getting top approved articles', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticlesByTag(
        tag: string,
        cursor: number,
        limit: number
    ): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(
                `SELECT a.id, a.author_id, a.title, a.content, a.category, a.region, a.image, a.status, a.rejection_reason, a.publish_date, a.created_at, a.updated_at
            FROM articles a
            JOIN article_tags at ON a.id = at.article_id
            JOIN tags t ON at.tag_id = t.id
            WHERE a.status = 'approved' AND t.name = ? AND a.id < ?
            ORDER BY a.id DESC
            LIMIT ?`,
                [tag, cursor, limit]
            );
            return ok(result);
        } catch (error) {
            logger.error('Error getting approved articles by tag', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticlesForRegions(
        regions: Region[],
        cursor: number,
        limit: number
    ): Promise<Result<Article[], RequestError>> {
        try {
            if (regions.length === 0) {
                return ok([]);
            }
            const [result] = await db.query<Article[]>(
                `SELECT id, author_id, title, content, category, region, image, publish_date, updated_at, rejection_reason, created_at, status FROM articles WHERE status = 'approved' AND region IN (?) AND id < ? ORDER BY id DESC LIMIT ?`,
                [regions, cursor, limit]
            );
            return ok(result);
        } catch (error) {
            logger.error('Error getting approved articles for regions', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getTrendingTags(): Promise<Result<Tag[], RequestError>> {
        try {
            const [result] = await db.query<Tag[]>(`
                SELECT 
                    t.id AS id,
                    t.name AS name,
                    SUM(COALESCE(a.views, 0) + COALESCE(w.views, 0)) AS total_views
                FROM tags t
                LEFT JOIN article_tags at ON at.tag_id = t.id
                LEFT JOIN article_views a ON a.article_id = at.article_id
                LEFT JOIN web_story_tags wt ON wt.tag_id = t.id
                LEFT JOIN web_story_views w ON w.web_story_id = wt.web_story_id
                GROUP BY t.id, t.name
                ORDER BY total_views DESC
                LIMIT 10;`);
            return ok(result);
        } catch (error) {
            logger.error('Error getting trending tags', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }
}

export const ArticleRepository = new ArticleRepositoryImpl();
