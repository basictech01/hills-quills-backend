import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { db } from '../database/db.ts';
import { Ad } from '../models/ad.model.ts';
import { Result, err, ok } from 'neverthrow';
import { ERRORS, RequestError } from '@utils/error.ts';
import createLogger from '@utils/logger.ts';

const logger = createLogger('@ad.repository');

export interface IAdRepository {
    create(
        type: string,
        image_url: string,
        title: string,
        link_url: string,
        description: string
    ): Promise<Result<Ad, RequestError>>;
    findById(id: number): Promise<Result<Ad, RequestError>>;
    findAll(): Promise<Result<Ad[], RequestError>>;
    update(
        id: number,
        type?: string,
        image_url?: string,
        title?: string,
        link_url?: string,
        description?: string
    ): Promise<Result<Ad, RequestError>>;
    delete(id: number): Promise<Result<Ad, RequestError>>;
}

export class AdRepositoryImpl implements IAdRepository {
    async create(
        type: string,
        image_url: string,
        title: string,
        link_url: string,
        description: string
    ): Promise<Result<Ad, RequestError>> {
        try {
            const query = `
      INSERT INTO ads (type, image_url, title, link_url, description)
      VALUES (?, ?, ?, ?, ?)
    `;

            const [result] = await db.execute<ResultSetHeader>(query, [
                type,
                image_url,
                title,
                link_url,
                description,
            ]);

            return await this.findById(result.insertId);
        } catch (error) {
            logger.error('Error creating ad', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async findById(id: number): Promise<Result<Ad, RequestError>> {
        try {
            const query = `SELECT * FROM ads WHERE id = ?`;

            const [rows] = await db.execute<Ad[]>(query, [id]);
            if (rows.length === 0) {
                return err(ERRORS.AD_NOT_FOUND);
            }

            return ok(rows[0]);
        } catch (error) {
            logger.error('Error finding ad by ID', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async findAll(): Promise<Result<Ad[], RequestError>> {
        try {
            const query = `SELECT * FROM ads ORDER BY created_at DESC`;
            const [rows] = await db.execute<Ad[]>(query);
            return ok(rows);
        } catch (error) {
            logger.error('Error finding all ads', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async update(
        id: number,
        type?: string,
        image_url?: string,
        title?: string,
        link_url?: string,
        description?: string
    ): Promise<Result<Ad, RequestError>> {
        try {
            const updateFields: string[] = [];
            const updateValues: any[] = [];

            if (type !== undefined) {
                updateFields.push('type = ?');
                updateValues.push(type);
            }

            if (image_url !== undefined) {
                updateFields.push('image_url = ?');
                updateValues.push(image_url);
            }

            if (title !== undefined) {
                updateFields.push('title = ?');
                updateValues.push(title);
            }

            if (link_url !== undefined) {
                updateFields.push('link_url = ?');
                updateValues.push(link_url);
            }

            if (description !== undefined) {
                updateFields.push('description = ?');
                updateValues.push(description);
            }

            if (updateFields.length === 0) {
                return err(ERRORS.INVALID_PARAMS);
            }

            const query = `UPDATE ads SET ${updateFields.join(', ')} WHERE id = ?`;

            updateValues.push(id);
            await db.execute(query, updateValues);
            return await this.findById(id);
        } catch (error) {
            logger.error('Error updating ad', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }

    async delete(id: number): Promise<Result<Ad, RequestError>> {
        try {
			const adResult = await this.findById(id);
			if (adResult.isErr()) {
				return err(ERRORS.AD_NOT_FOUND);
			}
            const query = `DELETE FROM ads WHERE id = ?`;
            await db.execute(query, [id]);
            return ok(adResult.value);
        } catch (error) {
            logger.error('Error deleting ad', error);
            return err(ERRORS.DATABASE_ERROR);
        }
    }
}

export const AdRepository = new AdRepositoryImpl();
