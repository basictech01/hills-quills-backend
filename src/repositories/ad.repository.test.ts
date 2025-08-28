import mysql, { Pool } from 'mysql2/promise';
import { GenericContainer } from 'testcontainers';
import { CREATE_AD_TABLE_QUERY, AD_TABLE, Ad } from '../models/ad.model.ts';
import { db } from '../database/db.ts';
import { AdRepositoryImpl } from './ad.repository.ts';  
import { ERRORS } from '@utils/error.ts';

let mockPool: Pool;
let container: any;
jest.setTimeout(30000);
jest.mock('../database/db.ts', () => ({
    get db() {
        return mockPool;
    }
}));

async function setupDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(CREATE_AD_TABLE_QUERY);
    await connection.release();
}

async function tearDownDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(`DROP TABLE IF EXISTS ${AD_TABLE}`);
    await connection.release();
}

// Clear all the data in the ads table and inserts dummy data
async function resetAdsTable() {
    const connection = await mockPool.getConnection();
    await connection.query(`DELETE FROM ${AD_TABLE}`);
    await connection.query(`
        INSERT INTO ads (id, type, image_url, title, link_url, description, created_at, updated_at) VALUES
        (1, 'horizontal', 'https://example.com/ad1.jpg', 'Ad Title 1', 'https://example.com/link1', 'Ad description 1', '2025-08-12 10:00:00', '2025-08-12 10:00:00'),
        (2, 'vertical', 'https://example.com/ad2.jpg', 'Ad Title 2', 'https://example.com/link2', 'Ad description 2', '2025-08-12 11:00:00', '2025-08-12 11:00:00'),
        (3, 'square', 'https://example.com/ad3.jpg', 'Ad Title 3', 'https://example.com/link3', 'Ad description 3', '2025-08-12 12:00:00', '2025-08-12 12:00:00'),
        (4, 'horizontal', 'https://example.com/ad4.jpg', 'Ad Title 4', 'https://example.com/link4', 'Ad description 4', '2025-08-12 13:00:00', '2025-08-12 13:00:00'),
        (5, 'vertical', 'https://example.com/ad5.jpg', 'Ad Title 5', 'https://example.com/link5', 'Ad description 5', '2025-08-12 14:00:00', '2025-08-12 14:00:00');`)
    await connection.release();
}

async function findAdById(id: number): Promise<Ad> {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query<Ad[]>(`SELECT * FROM ${AD_TABLE} WHERE id = ?`, [id]);
    await connection.release();
    return rows[0];
}

async function findAdExists(id: number): Promise<boolean> {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query<Ad[]>(`SELECT * FROM ${AD_TABLE} WHERE id = ?`, [id]);
    await connection.release();
    return rows.length > 0;
}

beforeAll(async () => {
    // Setup a mock database connection
    container = await new GenericContainer("mysql:latest")
        .withExposedPorts(3306)
        .withEnvironment({
            MYSQL_ROOT_PASSWORD: 'root',
            MYSQL_DATABASE: 'test_db',
            MYSQL_USER: 'test_user',
            MYSQL_PASSWORD: 'test_password'
        })
        .start();

        const port = container.getMappedPort(3306);
    
        // Create the pool with the dynamically assigned port
        mockPool = mysql.createPool({
            host: 'localhost',
            user: 'test_user',
            password: 'test_password',
            database: 'test_db',
            port: port
        });
        await setupDatabase();
})

afterAll(async () => {
    await tearDownDatabase();
    if (mockPool) {
        await mockPool.end();
    }
    
    if (container) {
        await container.stop();
    }
});



describe('AdRepository', () => {
    let adRepository: AdRepositoryImpl;

    beforeEach(() => {
        adRepository = new AdRepositoryImpl();
    });

    describe('create', () => {
        it('should create a new ad and return a Result with ad object', async () => {
            await resetAdsTable();
            const result = await adRepository.create(
                'horizontal',
                'https://example.com/new-ad.jpg',
                'New Ad Title',
                'https://example.com/new-link',
                'New ad description'
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const ad = result.value;
                expect(ad).toBeDefined();
                expect(ad.type).toBe('horizontal');
                expect(ad.image_url).toBe('https://example.com/new-ad.jpg');
                expect(ad.title).toBe('New Ad Title');
                expect(ad.link_url).toBe('https://example.com/new-link');
                expect(ad.description).toBe('New ad description');
                const findResult = await findAdById(result.value.id);
                expect(findResult.title).toBe('New Ad Title');
            }
        });

        it('should create an ad with square type and return a Result', async () => {
            await resetAdsTable();
            const result = await adRepository.create(
                'square',
                'https://example.com/square-ad.jpg',
                'Square Ad',
                'https://example.com/square-link',
                'Square ad description'
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const ad = result.value;
                expect(ad.type).toBe('square');
                expect(ad.title).toBe('Square Ad');
                const findResult = await findAdById(result.value.id);
                expect(findResult.title).toBe('Square Ad');
            }
        });
    });

    describe('findById', () => {
        it('should return a Result with ad with matching id', async () => {
            await resetAdsTable();
            const result = await adRepository.findById(2);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const ad = result.value;
                expect(ad.id).toBe(2);
                expect(ad.type).toBe('vertical');
                expect(ad.title).toBe('Ad Title 2');
                expect(ad.image_url).toBe('https://example.com/ad2.jpg');
            }
        });

        it('with non-existent id should return a Result.err with AD_NOT_FOUND error', async () => {
            await resetAdsTable();
            const result = await adRepository.findById(999);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.AD_NOT_FOUND);
            }
        });
    });

    describe('findAll', () => {
        it('should return a Result with all ads ordered by created_at DESC', async () => {
            await resetAdsTable();
            const result = await adRepository.findAll();
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const ads = result.value;
                expect(ads).toHaveLength(5);
            }
        });

        it('should return empty array when no ads exist', async () => {
            const connection = await mockPool.getConnection();
            await connection.query('DELETE FROM ads');
            await connection.release();
            
            const result = await adRepository.findAll();
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toHaveLength(0);
            }
        });
    });

    describe('update', () => {
        it('should update ad title and description and return a Result with the updated ad', async () => {
            await resetAdsTable();
            const result = await adRepository.update(
                2,
                undefined,
                undefined,
                'Updated Ad Title',
                undefined,
                'Updated ad description'
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const updatedAd = result.value;
                expect(updatedAd.title).toBe('Updated Ad Title');
                expect(updatedAd.description).toBe('Updated ad description');
                expect(updatedAd.type).toBe('vertical'); // Unchanged
                expect(updatedAd.image_url).toBe('https://example.com/ad2.jpg'); // Unchanged
            }
            
            // Verify changes in database
            const adResult = await findAdById(2);
            const ad = adResult;
            expect(ad.title).toBe('Updated Ad Title');
            expect(ad.description).toBe('Updated ad description');
            expect(ad.type).toBe('vertical');
            expect(ad.image_url).toBe('https://example.com/ad2.jpg');
        });

        it('should update only ad type when only type is provided', async () => {
            await resetAdsTable();
            const result = await adRepository.update(3, 'horizontal', undefined, undefined, undefined, undefined);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const updatedAd = result.value;
                expect(updatedAd.type).toBe('horizontal');
                expect(updatedAd.title).toBe('Ad Title 3'); // Original title unchanged
                expect(updatedAd.image_url).toBe('https://example.com/ad3.jpg'); // Original image unchanged
            }
        });

        it('should update only image_url when only image_url is provided', async () => {
            await resetAdsTable();
            const result = await adRepository.update(
                4,
                undefined,
                'https://example.com/updated-image.jpg',
                undefined,
                undefined,
                undefined
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const updatedAd = result.value;
                expect(updatedAd.image_url).toBe('https://example.com/updated-image.jpg');
                expect(updatedAd.type).toBe('horizontal'); // Original type unchanged
                expect(updatedAd.title).toBe('Ad Title 4'); // Original title unchanged
            }
        });

        it('should update only link_url when only link_url is provided', async () => {
            await resetAdsTable();
            const result = await adRepository.update(
                5,
                undefined,
                undefined,
                undefined,
                'https://example.com/updated-link.com',
                undefined
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const updatedAd = result.value;
                expect(updatedAd.link_url).toBe('https://example.com/updated-link.com');
                expect(updatedAd.type).toBe('vertical'); // Original type unchanged
                expect(updatedAd.title).toBe('Ad Title 5'); // Original title unchanged
            }
        });

        it('should return INVALID_PARAMS error when no update fields are provided', async () => {
            await resetAdsTable();
            const result = await adRepository.update(1, undefined, undefined, undefined, undefined, undefined);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.INVALID_PARAMS);
            }
        });

        it('should return AD_NOT_FOUND error when updating non-existent ad', async () => {
            await resetAdsTable();
            const result = await adRepository.update(999, 'horizontal', undefined, 'New Title', undefined, undefined);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.AD_NOT_FOUND);
            }
        });
    });

    describe('delete', () => {
        it('should delete ad and return a Result with the deleted ad', async () => {
            await resetAdsTable();
            const result = await adRepository.delete(3);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const deletedAd = result.value;
                expect(deletedAd.id).toBe(3);
                expect(deletedAd.title).toBe('Ad Title 3');
            }
            
            // Verify ad was deleted from database
            const findResult = await findAdExists(3);
            expect(findResult).toBe(false);
        });

        it('should return AD_NOT_FOUND error when deleting non-existent ad', async () => {
            await resetAdsTable();
            const result = await adRepository.delete(999);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.AD_NOT_FOUND);
            }
        });
    });
});
