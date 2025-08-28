import request from 'supertest';
import express from 'express';
import { GenericContainer } from 'testcontainers';
import mysql from 'mysql2/promise';
import adsRouter from '../../routes/ads.route.ts';
import { db } from '../../database/db.ts';
import { CREATE_AD_TABLE_QUERY, AD_TABLE } from '../../models/ad.model.ts';
import { CREATE_ADMIN_TABLE_QUERY, ADMIN_TABLE } from '../../models/admin.model.ts';
import { createAuthToken } from '../../utils/jwt.ts';
import bcrypt from 'bcryptjs';

let mockPool: any;
let container: any;
let app: express.Application;

jest.setTimeout(30000);

// Mock the database module
jest.mock('../../database/db.ts', () => ({
    get db() {
        return mockPool;
    }
}));

// Mock JWT secret for testing
jest.mock('../../config/env.ts', () => ({
    JWT_SECRET: 'test-secret',
    JWT_EXPIRES_IN: '1h'
}));

async function setupDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(CREATE_AD_TABLE_QUERY);
    await connection.query(CREATE_ADMIN_TABLE_QUERY);
    await connection.release();
}

async function tearDownDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(`DROP TABLE IF EXISTS ${AD_TABLE}`);
    await connection.query(`DROP TABLE IF EXISTS ${ADMIN_TABLE}`);
    await connection.release();
}

async function resetTables() {
    const connection = await mockPool.getConnection();
    
    // Clear existing data
    await connection.query(`DELETE FROM ${AD_TABLE}`);
    await connection.query(`DELETE FROM ${ADMIN_TABLE}`);
    
    // Insert test ads
    await connection.query(`
        INSERT INTO ads (id, type, image_url, title, link_url, description, created_at, updated_at) VALUES
        (1, 'horizontal', 'https://example.com/ad1.jpg', 'Test Ad 1', 'https://example.com/link1', 'Test description 1', '2025-01-12 10:00:00', '2025-01-12 10:00:00'),
        (2, 'vertical', 'https://example.com/ad2.jpg', 'Test Ad 2', 'https://example.com/link2', 'Test description 2', '2025-01-12 11:00:00', '2025-01-12 11:00:00'),
        (3, 'square', 'https://example.com/ad3.jpg', 'Test Ad 3', 'https://example.com/link3', 'Test description 3', '2025-01-12 12:00:00', '2025-01-12 12:00:00');
    `);
    
    // Create test admin
    const hashedPassword = await bcrypt.hash('testpassword123', 12);
    await connection.query(`
        INSERT INTO admins (id, email, password_hash, role, created_at) VALUES
        (1, 'admin@example.com', ?, 'super', '2025-01-12 10:00:00');
    `, [hashedPassword]);
    
    await connection.release();
}

beforeAll(async () => {
    // Setup a mock database connection using testcontainers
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
    
    // Create Express app for testing
    app = express();
    app.use(express.json());
    app.use('/ads', adsRouter);
});

afterAll(async () => {
    await tearDownDatabase();
    if (mockPool) {
        await mockPool.end();
    }
    
    if (container) {
        await container.stop();
    }
});

beforeEach(async () => {
    await resetTables();
    jest.clearAllMocks();
});

describe('Ads Routes Integration Tests', () => {
    describe('GET /', () => {
        it('should get all ads successfully without authentication', async () => {
            const response = await request(app)
                .get('/ads');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Advertisements retrieved successfully');
            expect(response.body.data).toBeDefined();
            expect(Array.isArray(response.body.data)).toBe(true);
            expect(response.body.data).toHaveLength(3);
            
            // Check first ad structure
            const firstAd = response.body.data[0];
            expect(firstAd.id).toBe(3);
        });

        it('should return empty array when no ads exist', async () => {
            // Clear all ads
            const connection = await mockPool.getConnection();
            await connection.query(`DELETE FROM ${AD_TABLE}`);
            await connection.release();

            const response = await request(app)
                .get('/ads');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toEqual([]);
        });
    });

    describe('GET /:id', () => {
        it('should get ad by id successfully', async () => {
            const response = await request(app)
                .get('/ads/1');

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Advertisement retrieved successfully');
            expect(response.body.data).toBeDefined();
            expect(response.body.data.id).toBe(1);
            expect(response.body.data.type).toBe('horizontal');
            expect(response.body.data.title).toBe('Test Ad 1');
        });

        it('should return 404 for non-existent ad', async () => {
            const response = await request(app)
                .get('/ads/999');

            expect(response.status).toBe(404);
            expect(response.body.success).toBe(false);
        });

        it('should return 400 for invalid id format', async () => {
            const response = await request(app)
                .get('/ads/invalid-id');

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });

        it('should return 400 for negative id', async () => {
            const response = await request(app)
                .get('/ads/-1');

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });

        it('should return 400 for zero id', async () => {
            const response = await request(app)
                .get('/ads/0');

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });
    });

    describe('POST / (Admin only)', () => {
        it('should create ad successfully with admin authentication', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'admin@example.com'
            });

            const newAd = {
                type: 'horizontal',
                image_url: 'https://example.com/new-ad.jpg',
                title: 'New Test Ad',
                link_url: 'https://example.com/new-link',
                description: 'New test description'
            };

            const response = await request(app)
                .post('/ads')
                .set('Authorization', `Bearer ${adminToken}`)
                .send(newAd);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Advertisement created successfully');
            expect(response.body.data).toBeDefined();
            expect(response.body.data.type).toBe(newAd.type);
            expect(response.body.data.title).toBe(newAd.title);
            expect(response.body.data.image_url).toBe(newAd.image_url);
            expect(response.body.data.link_url).toBe(newAd.link_url);
            expect(response.body.data.description).toBe(newAd.description);

            // Verify the database was actually updated
            const connection = await mockPool.getConnection();
            const [rows] = await connection.query(
                'SELECT * FROM ads WHERE title = ?',
                [newAd.title]
            );
            await connection.release();
            
            expect(rows.length).toBe(1);
            expect(rows[0].title).toBe(newAd.title);
        });

        it('should fail without authentication', async () => {
            const newAd = {
                type: 'horizontal',
                image_url: 'https://example.com/new-ad.jpg',
                title: 'New Test Ad',
                link_url: 'https://example.com/new-link',
                description: 'New test description'
            };

            const response = await request(app)
                .post('/ads')
                .send(newAd);

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });

        it('should fail with invalid token', async () => {
            const newAd = {
                type: 'horizontal',
                image_url: 'https://example.com/new-ad.jpg',
                title: 'New Test Ad',
                link_url: 'https://example.com/new-link',
                description: 'New test description'
            };

            const response = await request(app)
                .post('/ads')
                .set('Authorization', 'Bearer invalid-token')
                .send(newAd);

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });

        it('should fail for non-admin users', async () => {
            const userToken = createAuthToken({
                id: 1,
                is_admin: false,
                email: 'user@example.com'
            });

            const newAd = {
                type: 'horizontal',
                image_url: 'https://example.com/new-ad.jpg',
                title: 'New Test Ad',
                link_url: 'https://example.com/new-link',
                description: 'New test description'
            };

            const response = await request(app)
                .post('/ads')
                .set('Authorization', `Bearer ${userToken}`)
                .send(newAd);

            expect(response.status).toBe(403);
            expect(response.body.success).toBe(false);
        });

        it('should fail with missing required fields', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'admin@example.com'
            });

            const incompleteAd = {
                type: 'horizontal'
                // Missing required fields
            };

            const response = await request(app)
                .post('/ads')
                .set('Authorization', `Bearer ${adminToken}`)
                .send(incompleteAd);

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });

        it('should fail with invalid type', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'admin@example.com'
            });

            const invalidAd = {
                type: 'invalid-type',
                image_url: 'https://example.com/new-ad.jpg',
                title: 'New Test Ad',
                link_url: 'https://example.com/new-link',
                description: 'New test description'
            };

            const response = await request(app)
                .post('/ads')
                .set('Authorization', `Bearer ${adminToken}`)
                .send(invalidAd);

            expect(response.status).toBe(500); // Database constraint error
            expect(response.body.success).toBe(false);
        });
    });

    describe('PUT /:id (Admin only)', () => {
        it('should update ad successfully with admin authentication', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'admin@example.com'
            });

            const updateData = {
                id: 1,
                title: 'Updated Test Ad',
                description: 'Updated description'
            };

            const response = await request(app)
                .put('/ads/1')
                .set('Authorization', `Bearer ${adminToken}`)
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Advertisement updated successfully');
            expect(response.body.data).toBeDefined();
            expect(response.body.data.title).toBe(updateData.title);
            expect(response.body.data.description).toBe(updateData.description);

            // Verify the database was actually updated
            const connection = await mockPool.getConnection();
            const [rows] = await connection.query(
                'SELECT title, description FROM ads WHERE id = ?',
                [1]
            );
            await connection.release();
            
            expect(rows[0].title).toBe(updateData.title);
            expect(rows[0].description).toBe(updateData.description);
        });

        it('should fail without authentication', async () => {
            const updateData = {
                id: 1,
                title: 'Updated Test Ad'
            };

            const response = await request(app)
                .put('/ads/1')
                .send(updateData);

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });

        it('should fail for non-admin users', async () => {
            const userToken = createAuthToken({
                id: 1,
                is_admin: false,
                email: 'user@example.com'
            });

            const updateData = {
                id: 1,
                title: 'Updated Test Ad'
            };

            const response = await request(app)
                .put('/ads/1')
                .set('Authorization', `Bearer ${userToken}`)
                .send(updateData);

            expect(response.status).toBe(403);
            expect(response.body.success).toBe(false);
        });

        it('should return 404 for non-existent ad', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'admin@example.com'
            });

            const updateData = {
                id: 999,
                title: 'Updated Test Ad'
            };

            const response = await request(app)
                .put('/ads/999')
                .set('Authorization', `Bearer ${adminToken}`)
                .send(updateData);

            expect(response.status).toBe(404);
            expect(response.body.success).toBe(false);
        });

        it('should return 400 for invalid id format', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'admin@example.com'
            });

            const updateData = {
                id: 1,
                title: 'Updated Test Ad'
            };

            const response = await request(app)
                .put('/ads/invalid-id')
                .set('Authorization', `Bearer ${adminToken}`)
                .send(updateData);

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });
    });

    describe('DELETE /:id (Admin only)', () => {
        it('should delete ad successfully with admin authentication', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'admin@example.com'
            });

            const response = await request(app)
                .delete('/ads/1')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Advertisement deleted successfully');

            // Verify the ad was actually deleted from database
            const connection = await mockPool.getConnection();
            const [rows] = await connection.query(
                'SELECT * FROM ads WHERE id = ?',
                [1]
            );
            await connection.release();
            
            expect(rows.length).toBe(0);
        });

        it('should fail without authentication', async () => {
            const response = await request(app)
                .delete('/ads/1');

            expect(response.status).toBe(401);
            expect(response.body.success).toBe(false);
        });

        it('should fail for non-admin users', async () => {
            const userToken = createAuthToken({
                id: 1,
                is_admin: false,
                email: 'user@example.com'
            });

            const response = await request(app)
                .delete('/ads/1')
                .set('Authorization', `Bearer ${userToken}`);

            expect(response.status).toBe(403);
            expect(response.body.success).toBe(false);
        });

        it('should return 404 for non-existent ad', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'admin@example.com'
            });

            const response = await request(app)
                .delete('/ads/999')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(409);
            expect(response.body.success).toBe(false);
        });

        it('should return 400 for invalid id format', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'admin@example.com'
            });

            const response = await request(app)
                .delete('/ads/invalid-id')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(400);
            expect(response.body.success).toBe(false);
        });

        it('should handle attempting to delete already deleted ad', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'admin@example.com'
            });

            // First delete
            await request(app)
                .delete('/ads/1')
                .set('Authorization', `Bearer ${adminToken}`);

            // Second delete attempt
            const response = await request(app)
                .delete('/ads/1')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(409); // Ad already deleted error
            expect(response.body.success).toBe(false);
        });
    });
});
