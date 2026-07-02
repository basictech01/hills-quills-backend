import request from 'supertest';
import express from 'express';
import authorRouter from './author.route';
import { ERRORS } from '@utils/error';
import { ok, err } from 'neverthrow';
import { Author } from '@models/author.model';

// Mock the author controller
jest.mock('@controller/author.controller', () => ({
  updateAuthorProfile: jest.fn(),
  getPaginatedAllAuthors: jest.fn(),
  getAuthorById: jest.fn(),
  updateAuthorStatus: jest.fn(),
  deleteAuthor: jest.fn(),
  refreshToken: jest.fn(),
  signupAuthor: jest.fn(),
  loginAuthor: jest.fn(),
  getProfile: jest.fn(),
}));

jest.mock('../config/env', () => {
    return {
        JWT_SECRET: 'test-secret',
    }
})

// Import the mocked functions
import {
  updateAuthorProfile,
  getPaginatedAllAuthors,
  getAuthorById,
  updateAuthorStatus,
  deleteAuthor,
  refreshToken,
  signupAuthor,
  loginAuthor,
  getProfile,
} from '@controller/author.controller';
import { JWT_SECRET } from '../config/env';
import { createAuthToken, createExpiredAuthToken } from '@utils/jwt';

const mockUpdateAuthorProfile = updateAuthorProfile as jest.MockedFunction<typeof updateAuthorProfile>;
const mockGetPaginatedAllAuthors = getPaginatedAllAuthors as jest.MockedFunction<typeof getPaginatedAllAuthors>;
const mockGetAuthorById = getAuthorById as jest.MockedFunction<typeof getAuthorById>;
const mockUpdateAuthorStatus = updateAuthorStatus as jest.MockedFunction<typeof updateAuthorStatus>;
const mockDeleteAuthor = deleteAuthor as jest.MockedFunction<typeof deleteAuthor>;
const mockRefreshToken = refreshToken as jest.MockedFunction<typeof refreshToken>;
const mockSignupAuthor = signupAuthor as jest.MockedFunction<typeof signupAuthor>;
const mockLoginAuthor = loginAuthor as jest.MockedFunction<typeof loginAuthor>;
const mockGetProfile = getProfile as jest.MockedFunction<typeof getProfile>;

// Create test app
const app = express();
app.use(express.json());
app.use('/author', authorRouter);

function getAdminAuthToken() {
    return createAuthToken({
        id: 1,
        is_admin: true,
        email: 'test@admin.com',
    })
}

function getNonAdminAuthToken() {
    return createAuthToken({
        id: 2,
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

// Mock author data
const mockAuthor: Author = {
    id: 1,
    name: 'Test Author',
    email: 'test@author.com',
    password_hash: 'hashedpassword',
    about: 'Test author bio',
    profession: 'Writer',
    profile_photo_url: 'https://example.com/profile.jpg',
    is_active: true,
    created_at: new Date('2025-01-01T00:00:00.000Z'),
    updated_at: new Date('2025-01-01T00:00:00.000Z'),
} as Author;

const mockAuthResponse = {
    id: 1,
    name: 'Test Author',
    email: 'test@author.com',
    about: 'Test author bio',
    profession: 'Writer',
    profile_photo_url: 'https://example.com/profile.jpg',
    is_active: true,
    token: 'mock-access-token',
    refresh_token: 'mock-refresh-token'
};

describe('Author Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /all', () => {
    it('should successfully fetch all authors with admin authentication', async () => {
      // Arrange
      const mockAuthors = {
        data: [mockAuthor, { ...mockAuthor, id: 2, email: 'test2@author.com' }],
        pagination: { hasNext: false, nextCursor: 0 }
      };
      
      mockGetPaginatedAllAuthors.mockResolvedValue(ok(mockAuthors));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/author/all?cursor=1&limit=10')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthors.data)));
      expect(response.body.pagination).toEqual(JSON.parse(JSON.stringify(mockAuthors.pagination)));
      expect(response.body.message).toBe('Authors fetched successfully');
    });

    it('should successfully fetch all authors with search parameter', async () => {
      // Arrange
      const mockAuthors = {
        data: [mockAuthor],
        pagination: { hasNext: false, nextCursor: 0 }
      };
      
      mockGetPaginatedAllAuthors.mockResolvedValue(ok(mockAuthors));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/author/all?cursor=1&limit=10')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthors.data)));
      expect(response.body.pagination).toEqual(JSON.parse(JSON.stringify(mockAuthors.pagination)));
      expect(response.body.message).toBe('Authors fetched successfully');
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/author/all')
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
        .get('/author/all')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when controller returns an error', async () => {
      // Arrange
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      mockGetPaginatedAllAuthors.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/author/all?cursor=1&limit=10')
        .set('Authorization', `Bearer ${token}`)
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INTERNAL_SERVER_ERROR.code);
      expect(response.body.error.message).toBe(ERRORS.INTERNAL_SERVER_ERROR.message);
    });
  });

  describe('GET /', () => {
    it('should successfully get self author profile', async () => {
      // Arrange
      mockGetProfile.mockResolvedValue(ok(mockAuthor));
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/author/')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthor)));
      expect(response.body.message).toBe('Author profile retrieved successfully');
    });

    it('should return error when user is not authenticated', async () => {
      // Act
      const response = await request(app)
        .get('/author/')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when controller returns an error', async () => {
      // Arrange
      const controllerError = ERRORS.AUTHOR_NOT_FOUND;
      mockGetProfile.mockResolvedValue(err(controllerError));
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/author/')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('GET /:authorId', () => {
    it('should successfully fetch author by ID with admin authentication', async () => {
      // Arrange
      const authorId = 1;
      mockGetAuthorById.mockResolvedValue(ok(mockAuthor));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get(`/author/${authorId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthor)));
      expect(response.body.message).toBe('Author fetched successfully');
    });

    it('should return error when author ID is not a number', async () => {
      // Arrange
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/author/invalid')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_AUTHOR_ID.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_AUTHOR_ID.message);
    });

    it('should return error when author ID is decimal', async () => {
      // Arrange
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/author/1.5')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_AUTHOR_ID.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_AUTHOR_ID.message);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/author/1')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.ADMIN_ONLY_ROUTE.code);
      expect(response.body.error.message).toBe(ERRORS.ADMIN_ONLY_ROUTE.message);
    });

    it('should return error when controller returns author not found', async () => {
      // Arrange
      const authorId = 999;
      const controllerError = ERRORS.AUTHOR_NOT_FOUND;
      mockGetAuthorById.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get(`/author/${authorId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('POST /signup', () => {
    it('should successfully signup author with all required fields', async () => {
      // Arrange
      const requestBody = {
        name: 'New Author',
        email: 'new@author.com',
        password: 'password123',
        about: 'New author bio',
        profession: 'Writer',
        profile_photo_url: 'https://example.com/new-profile.jpg',
      };
      
      mockSignupAuthor.mockResolvedValue(ok(mockAuthResponse));

      // Act
      const response = await request(app)
        .post('/author/signup')
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthResponse)));
      expect(response.body.message).toBe('Author signed up successfully');
    });

    it('should successfully signup author with only required fields', async () => {
      // Arrange
      const requestBody = {
        name: 'New Author',
        email: 'new@author.com',
        password: 'password123',
      };
      
      mockSignupAuthor.mockResolvedValue(ok(mockAuthResponse));

      // Act
      const response = await request(app)
        .post('/author/signup')
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthResponse)));
    });

    it('should return error when name is missing', async () => {
      // Arrange
      const requestBody = {
        email: 'new@author.com',
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/author/signup')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when email is missing', async () => {
      // Arrange
      const requestBody = {
        name: 'New Author',
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/author/signup')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when password is missing', async () => {
      // Arrange
      const requestBody = {
        name: 'New Author',
        email: 'new@author.com',
      };

      // Act
      const response = await request(app)
        .post('/author/signup')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when email format is invalid', async () => {
      // Arrange
      const requestBody = {
        name: 'New Author',
        email: 'invalid-email',
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/author/signup')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when controller returns email already exists', async () => {
      // Arrange
      const requestBody = {
        name: 'New Author',
        email: 'existing@author.com',
        password: 'password123',
      };
      const controllerError = ERRORS.AUTHOR_EMAIL_EXISTS;
      
      mockSignupAuthor.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/author/signup')
        .send(requestBody)
        .expect(409);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('POST /login', () => {
    it('should successfully login author', async () => {
      // Arrange
      const requestBody = {
        email: 'test@author.com',
        password: 'password123',
      };
      
      mockLoginAuthor.mockResolvedValue(ok(mockAuthResponse));

      // Act
      const response = await request(app)
        .post('/author/login')
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthResponse)));
      expect(response.body.message).toBe('Author logged in successfully');
    });

    it('should return error when email is missing', async () => {
      // Arrange
      const requestBody = {
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/author/login')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when password is missing', async () => {
      // Arrange
      const requestBody = {
        email: 'test@author.com',
      };

      // Act
      const response = await request(app)
        .post('/author/login')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when email format is invalid', async () => {
      // Arrange
      const requestBody = {
        email: 'invalid-email',
        password: 'password123',
      };

      // Act
      const response = await request(app)
        .post('/author/login')
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when controller returns invalid credentials', async () => {
      // Arrange
      const requestBody = {
        email: 'test@author.com',
        password: 'wrongpassword',
      };
      const controllerError = ERRORS.INVALID_AUTHOR_CREDENTIALS;
      
      mockLoginAuthor.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/author/login')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('PUT /authors/status', () => {
    it('should successfully update author status with admin authentication', async () => {
      // Arrange
      const requestBody = {
        authorID: 1,
        is_active: false,
      };
      
      mockUpdateAuthorStatus.mockResolvedValue(ok(mockAuthor));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/authors/status')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthor)));
      expect(response.body.message).toBe('Author status updated successfully');
    });

    it('should return error when authorID is missing', async () => {
      // Arrange
      const requestBody = {
        is_active: false,
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/authors/status')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when is_active is missing', async () => {
      // Arrange
      const requestBody = {
        authorID: 1,
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/authors/status')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when authorID is not a positive integer', async () => {
      // Arrange
      const requestBody = {
        authorID: -1,
        is_active: false,
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/authors/status')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const requestBody = {
        authorID: 1,
        is_active: false,
      };
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/authors/status')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.ADMIN_ONLY_ROUTE.code);
      expect(response.body.error.message).toBe(ERRORS.ADMIN_ONLY_ROUTE.message);
    });
  });

  describe('PUT /', () => {
    it('should successfully update self author profile', async () => {
      // Arrange
      const requestBody = {
        name: 'Updated Name',
        email: 'updated@author.com',
        about: 'Updated bio',
        profession: 'Updated profession',
        profile_photo_url: 'https://example.com/updated-profile.jpg',
      };
      
      mockUpdateAuthorProfile.mockResolvedValue(ok(mockAuthor));
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthor)));
    });

    it('should successfully update author profile with only name', async () => {
      // Arrange
      const requestBody = {
        name: 'Updated Name Only',
      };
      
      mockUpdateAuthorProfile.mockResolvedValue(ok(mockAuthor));
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
    });

    it('should return error when user is not authenticated', async () => {
      // Arrange
      const requestBody = {
        name: 'Updated Name',
      };

      // Act
      const response = await request(app)
        .put('/author/')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when email format is invalid', async () => {
      // Arrange
      const requestBody = {
        email: 'invalid-email-format',
      };
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when profile_photo_url is invalid URL', async () => {
      // Arrange
      const requestBody = {
        profile_photo_url: 'not-a-valid-url',
      };
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /:authorId', () => {
    it('should successfully update author profile by admin', async () => {
      // Arrange
      const requestBody = {
        name: 'Admin Updated Name',
        email: 'admin-updated@author.com',
      };
      
      mockUpdateAuthorProfile.mockResolvedValue(ok(mockAuthor));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/1')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthor)));
      expect(response.body.message).toBe('Author profile updated successfully');
    });

    it('should return error when author ID is not a number', async () => {
      // Arrange
      const requestBody = {
        name: 'Updated Name',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/invalid')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_AUTHOR_ID.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_AUTHOR_ID.message);
    });

    it('should return error when request body is empty', async () => {
      // Arrange
      const requestBody = {};
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/1')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_REQUEST_BODY.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_REQUEST_BODY.message);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const requestBody = {
        name: 'Updated Name',
      };
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/author/1')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.ADMIN_ONLY_ROUTE.code);
      expect(response.body.error.message).toBe(ERRORS.ADMIN_ONLY_ROUTE.message);
    });
  });

  describe('DELETE /:authorID', () => {
    it('should successfully delete author by admin', async () => {
      // Arrange
      mockDeleteAuthor.mockResolvedValue(ok(mockAuthor));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/author/1')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAuthor)));
      expect(response.body.message).toBe('Author deleted successfully');
    });

    it('should return error when author ID is not a number', async () => {
      // Arrange
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/author/invalid')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_AUTHOR_ID.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_AUTHOR_ID.message);
    });

    it('should return error when author ID is decimal', async () => {
      // Arrange
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/author/1.5')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_AUTHOR_ID.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_AUTHOR_ID.message);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/author/1')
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
        .delete('/author/1')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when controller returns author not found', async () => {
      // Arrange
      const controllerError = ERRORS.AUTHOR_NOT_FOUND;
      mockDeleteAuthor.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/author/999')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('POST /refresh-token', () => {
    it('should successfully refresh token', async () => {
      // Arrange
      const requestBody = {
        refresh_token: 'valid-refresh-token',
      };
      
      const refreshResponse = 'new-access-token';
      
      mockRefreshToken.mockResolvedValue(ok(refreshResponse));

      // Act
      const response = await request(app)
        .post('/author/refresh-token')
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(refreshResponse)));
      expect(response.body.message).toBe('Token refreshed successfully');
    });

    it('should return error when refresh_token is missing', async () => {
      // Arrange
      const requestBody = {};

      // Act
      const response = await request(app)
        .post('/author/refresh-token')
        .send(requestBody);

      // Assert
      expect(response.body.success).toBe(false);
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
        .post('/author/refresh-token')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when controller returns expired refresh token', async () => {
      // Arrange
      const requestBody = {
        refresh_token: 'expired-refresh-token',
      };
      const controllerError = ERRORS.TOKEN_EXPIRED;
      
      mockRefreshToken.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .post('/author/refresh-token')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('Token validation', () => {
    it('should return error when authorization token is expired', async () => {
      // Arrange
      const expiredToken = getExpiredAuthToken();

      // Act
      const response = await request(app)
        .get('/author/')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.TOKEN_EXPIRED.code);
      expect(response.body.error.message).toBe(ERRORS.TOKEN_EXPIRED.message);
    });

    it('should return error when authorization header format is invalid', async () => {
      // Act
      const response = await request(app)
        .get('/author/')
        .set('Authorization', 'InvalidFormat')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when authorization header is missing', async () => {
      // Act
      const response = await request(app)
        .get('/author/')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });
  });

});
