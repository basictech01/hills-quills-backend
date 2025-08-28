import request from 'supertest';
import express from 'express';
import { GenericContainer } from 'testcontainers';
import mysql from 'mysql2/promise';
import adminRouter from '../../routes/admin.route.ts';
import { db } from '../../database/db.ts';
import { CREATE_ADMIN_TABLE_QUERY, ADMIN_TABLE } from '../../models/admin.model.ts';
import { createAuthToken, createRefreshToken } from '../../utils/jwt.ts';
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
    await connection.query(CREATE_ADMIN_TABLE_QUERY);
    await connection.release();
}

async function tearDownDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(`DROP TABLE IF EXISTS ${ADMIN_TABLE}`);
    await connection.release();
}

async function resetAdminTable() {
    const connection = await mockPool.getConnection();
    await connection.query(`DELETE FROM ${ADMIN_TABLE}`);
    
    // Create test admin with hashed password
    const hashedPassword = await bcrypt.hash('testpassword123', 12);
    const hashedPassword2 = await bcrypt.hash('editorpassword', 12);
    
    await connection.query(`
        INSERT INTO admins (id, email, password_hash, role, created_at) VALUES
        (1, 'superadmin@example.com', ?, 'super', '2025-01-12 10:00:00'),
        (2, 'editor1@example.com', ?, 'editor', '2025-01-12 11:00:00');
    `, [hashedPassword, hashedPassword2]);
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
    app.use('/admin', adminRouter);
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
    await resetAdminTable();
    jest.clearAllMocks();
});

describe('Admin Routes Integration Tests', () => {
    describe('GET /', () => {
        it('should get admin profile successfully', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'superadmin@example.com'
            });
            
            const response = await request(app)
                .get('/admin')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Profile retrieved successfully');
            expect(response.body.data).toBeDefined();
            expect(response.body.data.id).toBe(1);
            expect(response.body.data.email).toBe('superadmin@example.com');
        });

        it('should fail without authentication', async () => {
            const response = await request(app)
                .get('/admin');

            expect(response.status).toBe(401);
        });

        it('should fail with invalid token', async () => {
            const response = await request(app)
                .get('/admin')
                .set('Authorization', 'Bearer invalid-token');

            expect(response.status).toBe(401);
        });

        it('should fail for non-admin users', async () => {
            const userToken = createAuthToken({
                id: 1,
                is_admin: false,
                email: 'user@example.com'
            });
            
            const response = await request(app)
                .get('/admin')
                .set('Authorization', `Bearer ${userToken}`);

            expect(response.status).toBe(403);
        });
    });

    describe('PUT /', () => {
        it('should update admin profile successfully', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'superadmin@example.com'
            });
            
            const response = await request(app)
                .put('/admin')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    email: 'updated@example.com'
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Profile updated successfully');
            expect(response.body.data).toBeDefined();
            expect(response.body.data.email).toBe('updated@example.com');

            // Verify the database was actually updated
            const connection = await mockPool.getConnection();
            const [rows] = await connection.query(
                'SELECT email FROM admins WHERE id = ?',
                [1]
            );
            await connection.release();
            
            expect(rows[0].email).toBe('updated@example.com');
        });

        it('should fail without authentication', async () => {
            const response = await request(app)
                .put('/admin')
                .send({
                    email: 'updated@example.com'
                });

            expect(response.status).toBe(401);
        });

        it('should fail with invalid email format', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'superadmin@example.com'
            });
            
            const response = await request(app)
                .put('/admin')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    email: 'invalid-email'
                });

            expect(response.status).toBe(400);
        });

        it('should fail for non-admin users', async () => {
            const userToken = createAuthToken({
                id: 1,
                is_admin: false,
                email: 'user@example.com'
            });
            
            const response = await request(app)
                .put('/admin')
                .set('Authorization', `Bearer ${userToken}`)
                .send({
                    email: 'updated@example.com'
                });

            expect(response.status).toBe(403);
        });

        it('should fail when email already exists', async () => {
            const adminToken = createAuthToken({
                id: 1,
                is_admin: true,
                email: 'superadmin@example.com'
            });
            
            const response = await request(app)
                .put('/admin')
                .set('Authorization', `Bearer ${adminToken}`)
                .send({
                    email: 'editor1@example.com' // This email already exists
                });

            expect(response.status).toBe(409);
        });
    });

    describe('POST /signup', () => {
        it('should signup admin successfully', async () => {
            const response = await request(app)
                .post('/admin/signup')
                .send({
                    email: 'newadmin@example.com',
                    password: 'newpassword123'
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Admin signed up successfully');
            expect(response.body.data).toBeDefined();
            expect(response.body.data.email).toBe('newadmin@example.com');
            expect(response.body.data.token).toBeDefined();
            expect(response.body.data.refresh_token).toBeDefined();

            // Verify the database was actually updated
            const connection = await mockPool.getConnection();
            const [rows] = await connection.query(
                'SELECT email, role FROM admins WHERE email = ?',
                ['newadmin@example.com']
            );
            await connection.release();
            
            expect(rows.length).toBe(1);
            expect(rows[0].email).toBe('newadmin@example.com');
        });

        it('should fail with invalid email format', async () => {
            const response = await request(app)
                .post('/admin/signup')
                .send({
                    email: 'invalid-email',
                    password: 'password123'
                });

            expect(response.status).toBe(400);
        });

        it('should fail without password', async () => {
            const response = await request(app)
                .post('/admin/signup')
                .send({
                    email: 'test@example.com'
                });

            expect(response.status).toBe(400);
        });

        it('should fail when email already exists', async () => {
            const response = await request(app)
                .post('/admin/signup')
                .send({
                    email: 'superadmin@example.com', // This email already exists
                    password: 'password123'
                });

            expect(response.status).toBe(409);
        });
    });

    describe('POST /login', () => {
        it('should login admin successfully', async () => {
            const response = await request(app)
                .post('/admin/login')
                .send({
                    email: 'superadmin@example.com',
                    password: 'testpassword123'
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Admin logged in successfully');
            expect(response.body.data).toBeDefined();
            expect(response.body.data.email).toBe('superadmin@example.com');
            expect(response.body.data.role).toBe('super');
            expect(response.body.data.token).toBeDefined();
            expect(response.body.data.refresh_token).toBeDefined();
        });

        it('should fail with invalid credentials', async () => {
            const response = await request(app)
                .post('/admin/login')
                .send({
                    email: 'superadmin@example.com',
                    password: 'wrongpassword'
                });

            expect(response.status).toBe(401);
        });

        it('should fail with non-existent email', async () => {
            const response = await request(app)
                .post('/admin/login')
                .send({
                    email: 'nonexistent@example.com',
                    password: 'password123'
                });

            expect(response.status).toBe(404);
        });

        it('should fail with invalid email format', async () => {
            const response = await request(app)
                .post('/admin/login')
                .send({
                    email: 'invalid-email',
                    password: 'password123'
                });

            expect(response.status).toBe(400);
        });

        it('should fail without password', async () => {
            const response = await request(app)
                .post('/admin/login')
                .send({
                    email: 'superadmin@example.com'
                });

            expect(response.status).toBe(400);
        });
    });

    describe('POST /refresh-token', () => {
        it('should refresh token successfully', async () => {
            const refreshToken = createRefreshToken({
                id: 1,
                is_admin: true,
                email: 'superadmin@example.com'
            });

            const response = await request(app)
                .post('/admin/refresh-token')
                .send({
                    refresh_token: refreshToken
                });

            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.message).toBe('Token refreshed successfully');
            expect(response.body.data).toBeDefined();
            expect(typeof response.body.data).toBe('string'); // New access token
        });

        it('should fail with invalid refresh token', async () => {
            const response = await request(app)
                .post('/admin/refresh-token')
                .send({
                    refresh_token: 'invalid-refresh-token'
                });

            expect(response.status).toBe(401);
        });

        it('should fail without refresh token', async () => {
            const response = await request(app)
                .post('/admin/refresh-token')
                .send({});

            expect(response.status).toBe(401);
        });
    });
});
