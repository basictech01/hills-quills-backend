import { RowDataPacket, OkPacket, ResultSetHeader } from 'mysql2';
import { db } from '../database/db.ts';
import {
    Article,
    UttarakhandRegion,
    ArticleCategory,
    ArticleWithAuthor,
    ArticlePublishedView,
} from '../models/article.model.ts';
import { ERRORS, RequestError } from '@utils/error.ts';
import { err, ok, Result } from 'neverthrow';

export interface IArticleRepository {
    create(
        authorId: number,
        title: string,
        description: string,
        content: string,
        category: ArticleCategory,
        region: UttarakhandRegion,
        image: string
    ): Promise<Result<Article, RequestError>>;
    findById(id: number): Promise<Result<Article, RequestError>>;
    update(
        id: number,
        title?: string,
        description?: string,
        content?: string,
        category?: ArticleCategory,
        region?: UttarakhandRegion,
        image?: string
    ): Promise<Result<Article, RequestError>>;
    delete(id: number): Promise<Result<Article, RequestError>>;
    approveArticle(id: number): Promise<Result<Article, RequestError>>;
    updateStatusWithReason(
        id: number,
        status: string,
        reason?: string,
        publishDate?: Date
    ): Promise<Result<Article, RequestError>>;
    checkArticlesExist(ids: number): Promise<Result<boolean, RequestError>>;
    getApprovedArticleByID(id: number): Promise<Result<ArticlePublishedView, RequestError>>;
    getApprovedArticles(
        cursor: number,
        limit: number
    ): Promise<Result<ArticlePublishedView[], RequestError>>;
    getApprovedArticlesByCategory(
        category: ArticleCategory,
        cursor: number,
        limit: number
    ): Promise<Result<ArticlePublishedView[], RequestError>>;
    getApprovedArticlesByRegion(
        region: UttarakhandRegion,
        cursor: number,
        limit: number
    ): Promise<Result<ArticlePublishedView[], RequestError>>;
    getApprovedArticlesFromEachRegion(): Promise<Result<ArticlePublishedView[], RequestError>>;
    getApprovedArticlesRandomly(
        limit: number
    ): Promise<Result<ArticlePublishedView[], RequestError>>;
    searchApprovedArticles(
        cursor: number,
        limit: number,
        search: string
    ): Promise<Result<ArticlePublishedView[], RequestError>>;
}

type ArticleCount = RowDataPacket & {
    count: number;
};

export class ArticleRepositoryImpl implements IArticleRepository {
    async create(
        authorId: number,
        title: string,
        description: string,
        content: string,
        category: ArticleCategory,
        region: UttarakhandRegion,
        image: string
    ): Promise<Result<Article, RequestError>> {
        try {
            const [result] = await db.query<ResultSetHeader>(
                `INSERT INTO articles (author_id, title, description, content, category, region, image) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [authorId, title, description, content, category, region, image]
            );

            return await this.findById(result.insertId);
        } catch (error) {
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
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getArticles(cursor: number, limit: number): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(`SELECT id, author_id, title, description, content, category, region, image, status, rejection_reason, publish_date FROM articles WHERE AND id < ? ORDER BY id DESC LIMIT ?`, [cursor, limit]);
            return ok(result);
        } catch (error) {
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getPendingArticles(cursor: number, limit: number): Promise<Result<Article[], RequestError>> {
        try {
            const [result] = await db.query<Article[]>(`SELECT id, author_id, title, description, content, category, region, image, status, rejection_reason, publish_date FROM articles WHERE status = 'pending' AND id < ? ORDER BY id DESC LIMIT ?`, [cursor, limit]);
            return ok(result);
        } catch (error) {
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async update(
        id: number,
        title?: string,
        description?: string,
        content?: string,
        category?: ArticleCategory,
        region?: UttarakhandRegion,
        image?: string
    ): Promise<Result<Article, RequestError>> {
        try {
            const values = [];
            const updates: string[] = [];
            if (title) {
                updates.push('title = ?');
                values.push(title);
            }
            if (description) {
                updates.push('description = ?');
                values.push(description);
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
            if (updates.length !== 0) {
                values.push(id);
                const [result] = await db.query<ResultSetHeader>(
                    `UPDATE articles SET ${updates.join(', ')} WHERE id = ?`,
                    values
                );
            }
            return await this.findById(id);
        } catch (error) {
            return err(ERRORS.DATABASE_ERROR);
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
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticleByID(id: number): Promise<Result<ArticlePublishedView, RequestError>> {
        try {
            const [result] = await db.query<ArticlePublishedView[]>(
                `SELECT id, author_id, title, description, content, category, region, image, publish_date FROM articles WHERE id = ? AND status = 'approved'`,
                [id]
            );
            if (result.length === 0) {
                return err(ERRORS.ARTICLE_NOT_FOUND);
            }
            return ok(result[0]);
        } catch (error) {
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticles(
        cursor: number,
        limit: number
    ): Promise<Result<ArticlePublishedView[], RequestError>> {
        try {
            const [result] = await db.query<ArticlePublishedView[]>(
                `SELECT id, author_id, title, description, content, category, region, image, publish_date FROM articles WHERE status = 'approved' and id < ? ORDER BY id DESC LIMIT ?`,
                [cursor, limit]
            );
            return ok(result);
        } catch (error) {
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticlesByCategory(
        category: ArticleCategory,
        cursor: number,
        limit: number
    ): Promise<Result<ArticlePublishedView[], RequestError>> {
        try {
            const [result] = await db.query<ArticlePublishedView[]>(
                `SELECT id, author_id, title, description, content, category, region, image, publish_date FROM articles WHERE status = 'approved' AND category = ? AND id < ? ORDER BY id DESC LIMIT ?`,
                [category, cursor, limit]
            );
            return ok(result);
        } catch (error) {
            console.log(error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticlesByRegion(
        region: UttarakhandRegion,
        cursor: number,
        limit: number
    ): Promise<Result<ArticlePublishedView[], RequestError>> {
        try {
            const [result] = await db.query<ArticlePublishedView[]>(
                `SELECT id, author_id, title, description, content, category, region, image, publish_date FROM articles WHERE status = 'approved' AND region = ? AND id < ? ORDER BY id DESC LIMIT ?`,
                [region, cursor, limit]
            );
            return ok(result);
        } catch (error) {
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticlesFromEachRegion(): Promise<
        Result<ArticlePublishedView[], RequestError>
    > {
        try {
            const [result] = await db.query<
                ArticlePublishedView[]
            >(`SELECT a.id, a.author_id, a.title, a.description, a.content, 
                a.category, a.region, a.image, a.publish_date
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
            console.log(error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getApprovedArticlesRandomly(
        limit: number
    ): Promise<Result<ArticlePublishedView[], RequestError>> {
        try {
            const [result] = await db.query<ArticlePublishedView[]>(
                `SELECT id, author_id, title, description, content, category, region, image, publish_date FROM articles WHERE status = 'approved' ORDER BY RAND() LIMIT ?`,
                [limit]
            );
            return ok(result);
        } catch (error) {
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async searchApprovedArticles(
        cursor: number,
        limit: number,
        search: string
    ): Promise<Result<ArticlePublishedView[], RequestError>> {
        try {
            const [result] = await db.query<ArticlePublishedView[]>(
                `SELECT id, author_id, title, description, content, category, region, image, publish_date FROM articles WHERE status = 'approved' AND (title LIKE ? OR description LIKE ? OR content LIKE ?) AND id < ? ORDER BY id DESC LIMIT ?`,
                [`%${search}%`, `%${search}%`, `%${search}%`, cursor, limit]
            );
            return ok(result);
        } catch (error) {
            return err(ERRORS.DATABASE_ERROR);
        }   
    }
}

export const ArticleRepository = new ArticleRepositoryImpl();
