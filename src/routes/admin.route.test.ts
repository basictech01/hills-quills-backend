import request from 'supertest';
import express from 'express';
import adminRouter from './admin.route.ts';
import { ERRORS } from '@utils/error.ts';
import { ok, err } from 'neverthrow';
import { AdminView } from '@models/admin.model.ts';
import { LoginResponse } from '../types/login.ts';

// Mock the admin controller
jest.mock('../controller/admin.controller.ts', () => ({
  getProfile: jest.fn(),
  updateAdminProfile: jest.fn(),
  signupAdmin: jest.fn(),
  loginAdmin: jest.fn(),
  refreshToken: jest.fn(),
}));

jest.mock('../config/env.ts', () => {
    return {
        JWT_SECRET: 'test-secret',
    }
})

// Import the mocked functions
import {
  getProfile,
  updateAdminProfile,
  signupAdmin,
  loginAdmin,
  refreshToken,
} from '../controller/admin.controller.ts';
import { JWT_SECRET } from '../config/env.ts';
import { createAuthToken, createExpiredAuthToken } from '@utils/jwt.ts';

const mockGetProfile = getProfile as jest.MockedFunction<typeof getProfile>;
const mockUpdateAdminProfile = updateAdminProfile as jest.MockedFunction<typeof updateAdminProfile>;
const mockSignupAdmin = signupAdmin as jest.MockedFunction<typeof signupAdmin>;
const mockLoginAdmin = loginAdmin as jest.MockedFunction<typeof loginAdmin>;
const mockRefreshToken = refreshToken as jest.MockedFunction<typeof refreshToken>;

// Create test app
const app = express();
app.use(express.json());
app.use('/admin', adminRouter);

function getAdminAuthToken() {
    return createAuthToken({
        id: 1,
        is_admin: true,
        email: 'test@admin.com',
    })
}

function getNonAdminAuthToken() {
    return createAuthToken({
        id: 1,
        is_admin: false,
        email: 'test@author.com',
    })
}

function getExpiredAuthToken() {
    return createExpiredAuthToken({
        id: 1,
        is_admin: true,
        email: 'test@admin.com',
    })
}

// Mock admin data
const mockAdmin: AdminView = {
    id: 1,
    email: 'test@admin.com',
    role: 'super' as const,
};

const mockLoginResponse: LoginResponse<AdminView> = {
    id: 1,
    email: 'test@admin.com',
    role: 'super' as const,
    token: 'mock-token',
    refresh_token: 'mock-refresh-token',
};

describe('Admin Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /', () => {
    it('should successfully get admin profile', async () => {
      // Arrange
      mockGetProfile.mockResolvedValue(ok(mockAdmin));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAdmin)));
      expect(response.body.message).toBe('Profile retrieved successfully');
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.ADMIN_ONLY_ROUTE.code);
      expect(response.body.error.message).toBe(ERRORS.ADMIN_ONLY_ROUTE.message);
    });

    it('should return error when user is not authenticated', async () => {
      // Act
      const response = await request(app)
        .get('/admin/')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when authorization header is missing', async () => {
      // Act
      const response = await request(app)
        .get('/admin/')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when authorization header format is invalid', async () => {
      // Act
      const response = await request(app)
        .get('/admin/')
        .set('Authorization', 'InvalidFormat')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when authorization token is expired', async () => {
      // Arrange
      const expiredToken = getExpiredAuthToken();

      // Act
      const response = await request(app)
        .get('/admin/')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.TOKEN_EXPIRED.code);
      expect(response.body.error.message).toBe(ERRORS.TOKEN_EXPIRED.message);
    });

    it('should return error when controller returns an error', async () => {
      // Arrange
      const controllerError = ERRORS.ADMIN_NOT_FOUND;
      mockGetProfile.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('PUT /', () => {
    it('should successfully update admin profile', async () => {
      // Arrange
      const requestBody = {
        email: 'updated@admin.com',
      };
      const updatedAdmin: AdminView = { ...mockAdmin, email: 'updated@admin.com' };
      
      mockUpdateAdminProfile.mockResolvedValue(ok(updatedAdmin));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(updatedAdmin)));
      expect(response.body.message).toBe('Profile updated successfully');
    });

    it('should return error when email is missing', async () => {
      // Arrange
      const requestBody = {};
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when email is invalid', async () => {
      // Arrange
      const requestBody = {
        email: 'invalid-email',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when email is not string', async () => {
      // Arrange
      const requestBody = {
        email: 123,
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when request body is empty', async () => {
      // Arrange
      const requestBody = {};
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const requestBody = {
        email: 'updated@admin.com',
      };
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.ADMIN_ONLY_ROUTE.code);
      expect(response.body.error.message).toBe(ERRORS.ADMIN_ONLY_ROUTE.message);
    });

    it('should return error when user is not authenticated', async () => {
      // Arrange
      const requestBody = {
        email: 'updated@admin.com',
      };

      // Act
      const response = await request(app)
        .put('/admin/')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when authorization token is expired', async () => {
      // Arrange
      const requestBody = {
        email: 'updated@admin.com',
      };
      const expiredToken = getExpiredAuthToken();

      // Act
      const response = await request(app)
        .put('/admin/')
        .set('Authorization', `Bearer ${expiredToken}`)
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.TOKEN_EXPIRED.code);
      expect(response.body.error.message).toBe(ERRORS.TOKEN_EXPIRED.message);
    });

    it('should return error when controller returns email exists error', async () => {
      // Arrange
      const requestBody = {
        email: 'existing@admin.com',
      };
      const controllerError = ERRORS.ADMIN_EMAIL_EXISTS;
      
      mockUpdateAdminProfile.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(409);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when controller returns internal server error', async () => {
      // Arrange
      const requestBody = {
        email: 'updated@admin.com',
      };
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      
      mockUpdateAdminProfile.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/admin/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('POST /signup', () => {
    it('should successfully signup admin with all required fields', async () => {
      // Arrange
      const requestBody = {
        email: 'new@admin.com',
        password: 'password123',
      };
      
      mockSignupAdmin.mockResolvedValue(ok(mockLoginResponse));

      // Act
      const response = await request(app)
        .post('/admin/signup')
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockLoginResponse)));
      expect(response.body.message).toBe('Admin signed up successfully');
    });

    it('should return error when email is missing', async () => {
      // Arrange
      const requestBody = {
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/admin/signup')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when password is missing', async () => {
      // Arrange
      const requestBody = {
        email: 'new@admin.com',
      };

      // Act
      const response = await request(app)
        .post('/admin/signup')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when request body is empty', async () => {
      // Arrange
      const requestBody = {};

      // Act
      const response = await request(app)
        .post('/admin/signup')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when email is invalid', async () => {
      // Arrange
      const requestBody = {
        email: 'invalid-email',
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/admin/signup')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when email is not string', async () => {
      // Arrange
      const requestBody = {
        email: 123,
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/admin/signup')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when password is not string', async () => {
      // Arrange
      const requestBody = {
        email: 'new@admin.com',
        password: 123,
      };

      // Act
      const response = await request(app)
        .post('/admin/signup')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when controller returns email exists error', async () => {
      // Arrange
      const requestBody = {
        email: 'existing@admin.com',
        password: 'password123',
      };
      const controllerError = ERRORS.ADMIN_EMAIL_EXISTS;
      
      mockSignupAdmin.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/signup')
        .send(requestBody)
        .expect(409);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when controller returns internal server error', async () => {
      // Arrange
      const requestBody = {
        email: 'new@admin.com',
        password: 'password123',
      };
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      
      mockSignupAdmin.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/signup')
        .send(requestBody)
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('POST /login', () => {
    it('should successfully login admin with valid credentials', async () => {
      // Arrange
      const requestBody = {
        email: 'test@admin.com',
        password: 'password123',
      };
      
      mockLoginAdmin.mockResolvedValue(ok(mockLoginResponse));

      // Act
      const response = await request(app)
        .post('/admin/login')
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockLoginResponse)));
      expect(response.body.message).toBe('Admin logged in successfully');
    });

    it('should return error when email is missing', async () => {
      // Arrange
      const requestBody = {
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/admin/login')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when password is missing', async () => {
      // Arrange
      const requestBody = {
        email: 'test@admin.com',
      };

      // Act
      const response = await request(app)
        .post('/admin/login')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when request body is empty', async () => {
      // Arrange
      const requestBody = {};

      // Act
      const response = await request(app)
        .post('/admin/login')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when email is invalid', async () => {
      // Arrange
      const requestBody = {
        email: 'invalid-email',
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/admin/login')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when email is not string', async () => {
      // Arrange
      const requestBody = {
        email: 123,
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/admin/login')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when password is not string', async () => {
      // Arrange
      const requestBody = {
        email: 'test@admin.com',
        password: 123,
      };

      // Act
      const response = await request(app)
        .post('/admin/login')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when controller returns admin not found', async () => {
      // Arrange
      const requestBody = {
        email: 'nonexistent@admin.com',
        password: 'password123',
      };
      const controllerError = ERRORS.ADMIN_NOT_FOUND;
      
      mockLoginAdmin.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/login')
        .send(requestBody)
        .expect(404);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when controller returns invalid credentials', async () => {
      // Arrange
      const requestBody = {
        email: 'test@admin.com',
        password: 'wrongpassword',
      };
      const controllerError = ERRORS.INVALID_ADMIN_CREDENTIALS;
      
      mockLoginAdmin.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/login')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when controller returns internal server error', async () => {
      // Arrange
      const requestBody = {
        email: 'test@admin.com',
        password: 'password123',
      };
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      
      mockLoginAdmin.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/login')
        .send(requestBody)
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('POST /refresh-token', () => {
    it('should successfully refresh token with valid refresh token', async () => {
      // Arrange
      const requestBody = {
        refresh_token: 'valid-refresh-token',
      };
      const newToken = 'new-access-token';
      
      mockRefreshToken.mockResolvedValue(ok(newToken));

      // Act
      const response = await request(app)
        .post('/admin/refresh-token')
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBe(newToken);
      expect(response.body.message).toBe('Token refreshed successfully');
    });

    it('should return error when refresh_token is missing', async () => {
      // Arrange
      const requestBody = {};
      const controllerError = ERRORS.INVALID_REFRESH_TOKEN;
      
      mockRefreshToken.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/refresh-token')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when refresh_token is not string', async () => {
      // Arrange
      const requestBody = {
        refresh_token: 123,
      };
      const controllerError = ERRORS.INVALID_REFRESH_TOKEN;
      
      mockRefreshToken.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/refresh-token')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when request body is empty', async () => {
      // Arrange
      const requestBody = {};
      const controllerError = ERRORS.INVALID_REFRESH_TOKEN;
      
      mockRefreshToken.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/refresh-token')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when controller returns invalid refresh token', async () => {
      // Arrange
      const requestBody = {
        refresh_token: 'invalid-refresh-token',
      };
      const controllerError = ERRORS.INVALID_REFRESH_TOKEN;
      
      mockRefreshToken.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/refresh-token')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when controller returns internal server error', async () => {
      // Arrange
      const requestBody = {
        refresh_token: 'valid-refresh-token',
      };
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      
      mockRefreshToken.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/refresh-token')
        .send(requestBody)
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should handle expired refresh token gracefully', async () => {
      // Arrange
      const requestBody = {
        refresh_token: 'expired-refresh-token',
      };
      const controllerError = ERRORS.INVALID_REFRESH_TOKEN;
      
      mockRefreshToken.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/refresh-token')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should handle malformed refresh token gracefully', async () => {
      // Arrange
      const requestBody = {
        refresh_token: 'malformed.token.here',
      };
      const controllerError = ERRORS.INVALID_REFRESH_TOKEN;
      
      mockRefreshToken.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/admin/refresh-token')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

});
