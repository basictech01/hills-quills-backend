
import { RowDataPacket, OkPacket, ResultSetHeader } from 'mysql2';
import { db } from '../database/db.ts';
import { Slide, WebStory } from '@models/web_story.model';
import { ERRORS, RequestError } from '@utils/error';
import { err, ok, Result } from 'neverthrow';

import createLogger from '@utils/logger';
import { Status } from 'cloudinary';
import { Region } from 'types/region.ts';
import { Category } from 'types/category.ts';
import { Tag } from '@models/tag.model.ts';
const logger = createLogger('@web_story.repository');



export interface IWebStoryRepository {
    getWebStories(cursor: number, limit: number): Promise<Result<WebStory[], RequestError>>;
    createWebStory(
        author_id: number,
        title: string,
        cover_image_url: string,
        status: Status,
        region: Region,
        category: Category
    ): Promise<Result<WebStory, RequestError>>;
    getWebStoryById(id: number): Promise<Result<WebStory, RequestError>>;
    createSlide(
        web_story_id: number,
        image_url: string,
        caption: string,
        slide_order: number,
        duration: number
    ): Promise<Result<Slide, RequestError>>;
    getSlideByID(id: number): Promise<Result<Slide, RequestError>>;
    addTagsToWebStory(web_story_id: number, tags: string[]): Promise<Result<Tag[], RequestError>>;
    updateWebStoryStatus(id: number, status: Status, rejection_reason: string | null): Promise<Result<WebStory, RequestError>>;
    deleteWebStory(id: number): Promise<Result<WebStory, RequestError>>;
    getSlidesByWebStoryId(web_story_id: number): Promise<Result<Slide[], RequestError>>;
    deleteSlidesById(id: number): Promise<Result<Slide, RequestError>>;
    getWebStoryTags(web_story_id: number): Promise<Result<Tag[], RequestError>>;
    getWebStoriesForRegions(regions: Region[], cursor: number, limit: number): Promise<Result<WebStory[], RequestError>>;
    updateTagsForWebStory(id: number, tags: string[]): Promise<Result<Tag[], RequestError>>;
    updateWebStory(id: number, title?: string, cover_image_url?: string, status?: Status, tags?: string[], region?: Region, category?: Category): Promise<Result<WebStory, RequestError>>;
    getSlidesByIds(slide_ids: number[]): Promise<Result<Slide[], RequestError>>;
    deleteSlidesByIds(slide_ids: number[]): Promise<Result<Slide[], RequestError>>;
    updateSlide(id: number, image_url?: string, caption?: string, slide_order?: number, duration?: number): Promise<Result<Slide, RequestError>>;
}


export class WebStoryRepositoryImpl implements IWebStoryRepository {

    async getWebStories(cursor: number, limit: number): Promise<Result<WebStory[], RequestError>> {
        try {
            const [rows] = await db.query<WebStory[]>(
                `SELECT id, title, author_id, cover_image_url, status, region, category, created_at, updated_at, rejection_reason FROM web_stories WHERE id < ? ORDER BY id DESC LIMIT ?`,
                [cursor, limit]
            );
            return ok(rows);
        } catch (error) {
            logger.error('Error fetching web stories', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getWebStoryById(id: number): Promise<Result<WebStory, RequestError>> {
        try {
            const [rows] = await db.query<WebStory[] & RowDataPacket[]>(
                `SELECT id, title, author_id, cover_image_url, status, region, category, created_at, updated_at, rejection_reason FROM web_stories WHERE id = ?`,
                [id]
            );
            if (rows.length === 0) {
                return err(ERRORS.WEB_STORY_NOT_FOUND);
            }
            return ok(rows[0]);
        } catch (error) {
            logger.error('Error fetching web story by ID', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async createWebStory(
        author_id: number,
        title: string,
        cover_image_url: string,
        status: Status,
        region: Region,
        category: Category
    ): Promise<Result<WebStory, RequestError>> {
        try {
            const [result] = await db.execute<ResultSetHeader>(
                `INSERT INTO web_stories (author_id, title, cover_image_url, status, region, category) VALUES (?, ?, ?, ?, ?, ?)`,
                [author_id, title, cover_image_url, status, region, category]
            );
            return await this.getWebStoryById(result.insertId);
        } catch (error) {
            logger.error('Error creating web story', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getSlideByID(id: number): Promise<Result<Slide, RequestError>> {
        try {
            const [rows] = await db.query<Slide[]>(
                `SELECT id, web_story_id, image_url, caption, slide_order, duration FROM slides WHERE id = ?`,
                [id]
            );
            if (rows.length === 0) {
                return err(ERRORS.WEB_STORY_NOT_FOUND);
            }
            return ok(rows[0]);
        } catch (error) {
            logger.error('Error fetching slide by ID', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async createSlide(
        web_story_id: number,
        image_url: string,
        caption: string,
        slide_order: number,
        duration: number
    ): Promise<Result<Slide, RequestError>> {
        try {
            const [result] = await db.execute<ResultSetHeader>(
                `INSERT INTO slides (web_story_id, image_url, caption, slide_order, duration) VALUES (?, ?, ?, ?, ?)`,
                [web_story_id, image_url, caption, slide_order, duration]
            );
            return await this.getSlideByID(result.insertId);
            
        } catch (error) {
            logger.error('Error creating slide', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getTagByTag(name: string): Promise<Result<Tag, RequestError>> {
        try {
            const [rows] = await db.query<Tag[]>(
                `SELECT id, name FROM tags WHERE name = ?`,
                [name]
            );
            if (rows.length === 0) {
                return err(ERRORS.TAG_NOT_FOUND);
            }
            return ok(rows[0]);
        } catch (error) {
            logger.error('Error fetching tag by name', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }


    async addTagsToWebStory(web_story_id: number, tags: string[]): Promise<Result<Tag[], RequestError>> {
        try {
            if (tags.length === 0) {
                return ok([]);
            }
            const tagRows: Tag[] = [];
            for(const tag of tags) {
                // Insert tag if not exists
                const result = await db.query<ResultSetHeader>(
                    `INSERT IGNORE INTO tags (name) VALUES (?)`,
                    [tag]
                );
                const tagRow = await this.getTagByTag(tag);
                if(tagRow.isErr()) {
                    return err(tagRow.error);
                }
                tagRows.push(tagRow.value);
            }
            for(const tagRow of tagRows) {
                const result = await db.query<ResultSetHeader>(
                    `INSERT IGNORE INTO web_story_tags (web_story_id, tag_id) VALUES (?, ?)`,
                    [web_story_id, tagRow.id]
                );
            }
            return ok(tagRows);
        } catch (error) {
            logger.error('Error adding tags to web story', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async updateWebStoryStatus(id: number, status: Status, rejection_reason: string | null): Promise<Result<WebStory, RequestError>> {
        try {
            const [result] = await db.execute<ResultSetHeader>(
                `UPDATE web_stories SET status = ?, rejection_reason = ?  WHERE id = ?`,
                [status, rejection_reason , id]
            );
            if (result.affectedRows === 0) {
                return err(ERRORS.WEB_STORY_NOT_FOUND);
            }
            return await this.getWebStoryById(id);
        } catch (error) {
            logger.error('Error updating web story status', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async deleteWebStory(id: number): Promise<Result<WebStory, RequestError>> {
        try {
            const existing = await this.getWebStoryById(id);
            if (existing.isErr()) {
                return err(ERRORS.WEB_STORY_NOT_FOUND);
            }
            const [result] = await db.execute<ResultSetHeader>(
                `DELETE FROM web_stories WHERE id = ?`,
                [id]
            );
            return existing;
        }
        catch (error) {
            logger.error('Error deleting web story', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getSlidesByWebStoryId(web_story_id: number): Promise<Result<Slide[], RequestError>> {
        try {
            const [rows] = await db.query<Slide[]>(
                `SELECT id, web_story_id, image_url, caption, slide_order, duration FROM slides WHERE web_story_id = ? ORDER BY slide_order ASC`,
                [web_story_id]
            );
            return ok(rows);
        } catch (error) {
            logger.error('Error fetching slides by web story ID', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async deleteSlidesById(id: number): Promise<Result<Slide, RequestError>> {
        try {
            const existing = await this.getSlideByID(id);
            if (existing.isErr()) {
                return err(ERRORS.WEB_STORY_NOT_FOUND);
            }
            const [result] = await db.execute<ResultSetHeader>(
                `DELETE FROM slides WHERE id = ?`,
                [id]
            );
            return existing
        } catch (error) {
            logger.error('Error deleting slide by ID', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getWebStoryTags(web_story_id: number): Promise<Result<Tag[], RequestError>> {
        try {
            const [rows] = await db.query<Tag[]>(
                `SELECT t.id, t.name FROM tags t
                 JOIN web_story_tags wst ON t.id = wst.tag_id
                 WHERE wst.web_story_id = ?`,
                [web_story_id]
            );
            return ok(rows);
        } catch (error) {
            logger.error('Error fetching tags for web story', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }   

    async getWebStoriesForRegions(regions: Region[], cursor: number, limit: number): Promise<Result<WebStory[], RequestError>> {
        try {
            const [result] = await db.query<WebStory[]>(`SELECT id, title, author_id, cover_image_url, status, region, category, created_at, updated_at, rejection_reason FROM web_stories WHERE status = 'approved' AND region IN (?) AND id < ? ORDER BY id DESC LIMIT ?`, [regions, cursor, limit]);
            return ok(result);
        } catch (error) {
            logger.error('Error getting web stories for regions', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async updateTagsForWebStory(id: number, tags: string[]): Promise<Result<Tag[], RequestError>> {
        try {
            // First, delete existing tags for the article
            await db.query<ResultSetHeader>(`DELETE FROM web_story_tags WHERE web_story_id = ?`, [
                id,
            ]);
            // Now, add the new tags
            return await this.addTagsToWebStory(id, tags);
        } catch (error) {
            logger.error('Error updating tags for article', error);
            return err(ERRORS.ERROR_UPDATING_TAGS);
        }
    }

    async updateWebStory(id: number, title?: string, cover_image_url?: string, status?: Status, tags?: string[], region?: Region, category?: Category): Promise<Result<WebStory, RequestError>> {
        try {
            const updates: string[] = [];
            const values: any[] = [];
            if (title) {
                updates.push('title = ?');
                values.push(title);
            }
            if (cover_image_url) {
                updates.push('cover_image_url = ?');
                values.push(cover_image_url);
            }
            if (status) {
                updates.push('status = ?');
                values.push(status);
            }
            if (region) {
                updates.push('region = ?');
                values.push(region);
            }
            if (category) {
                updates.push('category = ?');
                values.push(category);
            }
            if (tags) {
                const tagUpdateResult = await this.updateTagsForWebStory(id, tags);
                if (tagUpdateResult.isErr()) {
                    return err(tagUpdateResult.error);
                }
                if (updates.length === 0) {
                    return await this.getWebStoryById(id);
                }
            }
            if (updates.length === 0) {
                return err(ERRORS.INVALID_PARAMS);
            }
            const query = `UPDATE web_stories SET ${updates.join(', ')} WHERE id = ?`;
            values.push(id);
            await db.execute(query, values);
            return await this.getWebStoryById(id);
        } catch (error) {
            logger.error('Error updating web story', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async getSlidesByIds(slide_ids: number[]): Promise<Result<Slide[], RequestError>> {
        try {
            const [result] = await db.query<Slide[]>(`SELECT id, web_story_id, image_url, caption, slide_order, duration FROM slides WHERE id IN (?)`, [slide_ids]);
            return ok(result);
        } catch (error) {
            logger.error('Error fetching slides by IDs', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async deleteSlidesByIds(slide_ids: number[]): Promise<Result<Slide[], RequestError>> {
        try {
            const slides = await this.getSlidesByIds(slide_ids);
            if (slides.isErr()) {
                return err(slides.error);
            }
            const [result] = await db.query<ResultSetHeader>(`DELETE FROM slides WHERE id IN (?)`, [slide_ids]);
            return ok(slides.value);
        } catch (error) {
            logger.error('Error deleting slides by IDs', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async updateSlide(id: number, image_url?: string, caption?: string, slide_order?: number, duration?: number): Promise<Result<Slide, RequestError>> {
        try {
            const updates: string[] = [];
            const values: any[] = [];
            if (image_url) {
                updates.push('image_url = ?');
                values.push(image_url);
            }
            if (caption) {
                updates.push('caption = ?');
                values.push(caption);
            }
            if (slide_order) {
                updates.push('slide_order = ?');
                values.push(slide_order);
            }
            if (duration) {
                updates.push('duration = ?');
                values.push(duration);
            }
            if (updates.length === 0) {
                return err(ERRORS.INVALID_PARAMS);
            }
            const query = `UPDATE slides SET ${updates.join(', ')} WHERE id = ?`;
            values.push(id);
            await db.execute(query, values);
            return await this.getSlideByID(id);
        } catch (error) {
            logger.error('Error updating slide', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }
    
}

export const WebStoryRepository = new WebStoryRepositoryImpl();