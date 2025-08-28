import request from 'supertest';
import express from 'express';
import articleRouter from './articles.route.ts';
import { ERRORS } from '@utils/error.ts';
import { ok, err } from 'neverthrow';
import { Article, ArticlePublishedView } from '@models/article.model.ts';

// Mock the article controller
jest.mock('@controller/article.controller.ts', () => ({
  getArticles: jest.fn(),
  getPendingArticles: jest.fn(),
  getApprovedArticles: jest.fn(),
  searchApprovedArticles: jest.fn(),
  getApprovedArticlesByCategory: jest.fn(),
  getApprovedArticlesByRegion: jest.fn(),
  getApprovedArticleById: jest.fn(),
  createArticle: jest.fn(),
  approveArticle: jest.fn(),
  rejectArticle: jest.fn(),
  deleteArticle: jest.fn(),
  updateArticle: jest.fn(),
}));

jest.mock('../config/env.ts', () => {
    return {
        JWT_SECRET: 'test-secret',
    }
})

// Import the mocked functions
import {
  getArticles,
  getPendingArticles,
  getApprovedArticles,
  searchApprovedArticles,
  getApprovedArticlesByCategory,
  getApprovedArticlesByRegion,
  getApprovedArticleById,
  createArticle,
  approveArticle,
  rejectArticle,
  deleteArticle,
  updateArticle,
} from '@controller/article.controller.ts';
import { createAuthToken, createExpiredAuthToken } from '@utils/jwt.ts';

const mockGetArticles = getArticles as jest.MockedFunction<typeof getArticles>;
const mockGetPendingArticles = getPendingArticles as jest.MockedFunction<typeof getPendingArticles>;
const mockGetApprovedArticles = getApprovedArticles as jest.MockedFunction<typeof getApprovedArticles>;
const mockSearchApprovedArticles = searchApprovedArticles as jest.MockedFunction<typeof searchApprovedArticles>;
const mockGetApprovedArticlesByCategory = getApprovedArticlesByCategory as jest.MockedFunction<typeof getApprovedArticlesByCategory>;
const mockGetApprovedArticlesByRegion = getApprovedArticlesByRegion as jest.MockedFunction<typeof getApprovedArticlesByRegion>;
const mockGetApprovedArticleById = getApprovedArticleById as jest.MockedFunction<typeof getApprovedArticleById>;
const mockCreateArticle = createArticle as jest.MockedFunction<typeof createArticle>;
const mockApproveArticle = approveArticle as jest.MockedFunction<typeof approveArticle>;
const mockRejectArticle = rejectArticle as jest.MockedFunction<typeof rejectArticle>;
const mockDeleteArticle = deleteArticle as jest.MockedFunction<typeof deleteArticle>;
const mockUpdateArticle = updateArticle as jest.MockedFunction<typeof updateArticle>;

// Create test app
const app = express();
app.use(express.json());
app.use('/articles', articleRouter);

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

// Mock article data
const mockArticle: Article = {
    id: 1,
    author_id: 2,
    title: 'Test Article',
    description: 'Test description',
    content: 'Test content',
    category: 'politics',
    region: 'dehradun',
    image: 'https://example.com/image.jpg',
    status: 'approved',
    rejection_reason: null,
    publish_date: new Date('2025-01-01T00:00:00.000Z'),
    created_at: new Date('2025-01-01T00:00:00.000Z'),
    updated_at: new Date('2025-01-01T00:00:00.000Z'),
} as Article;

const mockArticlePublishedView: ArticlePublishedView = {
    id: 1,
    author_id: 2,
    title: 'Test Article',
    description: 'Test description',
    content: 'Test content',
    category: 'politics',
    region: 'dehradun',
    image: 'https://example.com/image.jpg',
    publish_date: new Date('2025-01-01T00:00:00.000Z'),
} as ArticlePublishedView;

const mockArticlesArray = [mockArticle];
const mockPublishedArticlesArray = [mockArticlePublishedView];

describe('Article Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /', () => {
    it('should successfully fetch approved articles for public', async () => {
      // Arrange
      mockGetApprovedArticles.mockResolvedValue(ok(mockPublishedArticlesArray));

      // Act
      const response = await request(app)
        .get('/articles?cursor=1&limit=10')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockPublishedArticlesArray)));
      expect(response.body.message).toBe('Articles fetched successfully');
    });

    it('should use default pagination values when not provided', async () => {
      // Arrange
      mockGetApprovedArticles.mockResolvedValue(ok(mockPublishedArticlesArray));

      // Act
      const response = await request(app)
        .get('/articles')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
    });

    it('should return error when controller returns an error', async () => {
      // Arrange
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      mockGetApprovedArticles.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get('/articles')
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('GET /search', () => {
    it('should successfully search approved articles', async () => {
      // Arrange
      const searchTerm = 'test search';
      mockSearchApprovedArticles.mockResolvedValue(ok(mockPublishedArticlesArray));

      // Act
      const response = await request(app)
        .get(`/articles/search?cursor=1&limit=10&search=${encodeURIComponent(searchTerm)}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockPublishedArticlesArray)));
      expect(response.body.message).toBe('Articles fetched successfully');
    });

    it('should return error when search parameter is missing', async () => {
      // Act
      const response = await request(app)
        .get('/articles/search?cursor=1&limit=10')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /category/:category', () => {
    it('should successfully fetch articles by category', async () => {
      // Arrange
      const category = 'politics';
      mockGetApprovedArticlesByCategory.mockResolvedValue(ok(mockPublishedArticlesArray));

      // Act
      const response = await request(app)
        .get(`/articles/category/${category}?cursor=1&limit=10`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockPublishedArticlesArray)));
      expect(response.body.message).toBe('Articles fetched successfully');
    });

    it('should return error when controller returns invalid category error', async () => {
      // Arrange
      const category = 'invalid_category';
      const controllerError = ERRORS.INVALID_CATEGORY;
      mockGetApprovedArticlesByCategory.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get(`/articles/category/${category}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('GET /region/:region', () => {
    it('should successfully fetch articles by region', async () => {
      // Arrange
      const region = 'dehradun';
      mockGetApprovedArticlesByRegion.mockResolvedValue(ok(mockPublishedArticlesArray));

      // Act
      const response = await request(app)
        .get(`/articles/region/${region}?cursor=1&limit=10`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockPublishedArticlesArray)));
      expect(response.body.message).toBe('Articles fetched successfully');
    });

    it('should return error when controller returns invalid region error', async () => {
      // Arrange
      const region = 'invalid_region';
      const controllerError = ERRORS.INVALID_REGION;
      mockGetApprovedArticlesByRegion.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get(`/articles/region/${region}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('GET /articles/:id', () => {
    it('should successfully fetch article by ID', async () => {
      // Arrange
      const articleId = 1;
      mockGetApprovedArticleById.mockResolvedValue(ok(mockArticlePublishedView));

      // Act
      const response = await request(app)
        .get(`/articles/articles/${articleId}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockArticlePublishedView)));
      expect(response.body.message).toBe('Article fetched successfully');
    });

    it('should return error when article ID is not a number', async () => {
      // Act
      const response = await request(app)
        .get('/articles/articles/invalid')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when article ID is decimal', async () => {
      // Act
      const response = await request(app)
        .get('/articles/articles/1.5')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when article ID is zero or negative', async () => {
      // Act
      const response = await request(app)
        .get('/articles/articles/0')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when controller returns article not found', async () => {
      // Arrange
      const articleId = 999;
      const controllerError = ERRORS.ARTICLE_NOT_FOUND;
      mockGetApprovedArticleById.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get(`/articles/articles/${articleId}`)
        .expect(404);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('GET /all (Admin)', () => {
    it('should successfully fetch all articles with admin authentication', async () => {
      // Arrange
      mockGetArticles.mockResolvedValue(ok(mockArticlesArray));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/articles/all?cursor=1&limit=10')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockArticlesArray)));
      expect(response.body.message).toBe('Articles fetched successfully');
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/articles/all')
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
        .get('/articles/all')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });
  });

  describe('GET /pending (Admin)', () => {
    it('should successfully fetch pending articles with admin authentication', async () => {
      // Arrange
      mockGetPendingArticles.mockResolvedValue(ok(mockArticlesArray));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/articles/pending?cursor=1&limit=10')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockArticlesArray)));
      expect(response.body.message).toBe('Articles fetched successfully');
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/articles/pending')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.ADMIN_ONLY_ROUTE.code);
      expect(response.body.error.message).toBe(ERRORS.ADMIN_ONLY_ROUTE.message);
    });
  });

  describe('POST /', () => {
    it('should successfully create article with authenticated user', async () => {
      // Arrange
      const requestBody = {
        authorId: 2,
        title: 'New Article',
        description: 'New description',
        content: 'New content',
        category: 'politics',
        region: 'dehradun',
        image: 'https://example.com/new-image.jpg',
      };
      
      mockCreateArticle.mockResolvedValue(ok(mockArticle));
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/articles')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockArticle)));
      expect(response.body.message).toBe('Article created successfully');
    });

    it('should successfully create article with only required fields', async () => {
      // Arrange
      const requestBody = {
        authorId: 2,
        title: 'New Article',
        description: 'New description',
        content: 'New content',
        category: 'politics',
        region: 'Dehradun',
        image: 'https://example.com/new-image.jpg',
      };
      
      mockCreateArticle.mockResolvedValue(ok(mockArticle));
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/articles')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
    });

    it('should return error when required fields are missing', async () => {
      // Arrange
      const requestBody = {
        authorId: 2,
        title: 'New Article',
        // missing description, content, category
      };
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/articles')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when user is not authenticated', async () => {
      // Arrange
      const requestBody = {
        authorId: 2,
        title: 'New Article',
        description: 'New description',
        content: 'New content',
        category: 'politics',
      };

      // Act
      const response = await request(app)
        .post('/articles')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when controller returns invalid category error', async () => {
      // Arrange
      const requestBody = {
        authorId: 2,
        title: 'New Article',
        description: 'New description',
        content: 'New content',
        category: 'invalid_category',
        region: 'Dehradun',
        image: 'https://example.com/new-image.jpg',
      };
      const controllerError = ERRORS.INVALID_CATEGORY;
      mockCreateArticle.mockResolvedValue(err(controllerError));
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/articles')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('POST /:id/approve (Admin)', () => {
    it('should successfully approve article with admin authentication', async () => {
      // Arrange
      const articleId = 1;
      mockApproveArticle.mockResolvedValue(ok(mockArticle));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post(`/articles/${articleId}/approve`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockArticle)));
      expect(response.body.message).toBe('Article approved successfully');
    });

    it('should return error when article ID is invalid', async () => {
      // Arrange
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/articles/invalid/approve')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/articles/1/approve')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.ADMIN_ONLY_ROUTE.code);
      expect(response.body.error.message).toBe(ERRORS.ADMIN_ONLY_ROUTE.message);
    });
  });

  describe('POST /:id/reject (Admin)', () => {
    it('should successfully reject article with reason', async () => {
      // Arrange
      const articleId = 1;
      const requestBody = {
        rejection_reason: 'Does not meet quality standards',
      };
      mockRejectArticle.mockResolvedValue(ok(mockArticle));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post(`/articles/${articleId}/reject`)
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockArticle)));
      expect(response.body.message).toBe('Article rejected successfully');
    });

    it('should successfully reject article without reason', async () => {
      // Arrange
      const articleId = 1;
      const requestBody = {};
      mockRejectArticle.mockResolvedValue(ok(mockArticle));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post(`/articles/${articleId}/reject`)
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/articles/1/reject')
        .set('Authorization', `Bearer ${token}`)
        .send({})
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.ADMIN_ONLY_ROUTE.code);
      expect(response.body.error.message).toBe(ERRORS.ADMIN_ONLY_ROUTE.message);
    });
  });

  describe('PUT /:id', () => {
    it('should successfully update article with authenticated user', async () => {
      // Arrange
      const articleId = 1;
      const requestBody = {
        title: 'Updated Title',
        description: 'Updated description',
        category: 'economy',
      };
      mockUpdateArticle.mockResolvedValue(ok(mockArticle));
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put(`/articles/${articleId}`)
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockArticle)));
      expect(response.body.message).toBe('Article updated successfully');
    });

    it('should return error when article ID is invalid', async () => {
      // Arrange
      const requestBody = {
        title: 'Updated Title',
      };
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/articles/invalid')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when user is not authenticated', async () => {
      // Arrange
      const requestBody = {
        title: 'Updated Title',
      };

      // Act
      const response = await request(app)
        .put('/articles/1')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when controller returns forbidden error', async () => {
      // Arrange
      const articleId = 1;
      const requestBody = {
        title: 'Updated Title',
      };
      const controllerError = ERRORS.FORBIDDEN;
      mockUpdateArticle.mockResolvedValue(err(controllerError));
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put(`/articles/${articleId}`)
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('DELETE /:id (Admin)', () => {
    it('should successfully delete article with admin authentication', async () => {
      // Arrange
      const articleId = 1;
      mockDeleteArticle.mockResolvedValue(ok(mockArticle));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete(`/articles/${articleId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockArticle)));
      expect(response.body.message).toBe('Article deleted successfully');

    });

    it('should return error when article ID is invalid', async () => {
      // Arrange
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/articles/invalid')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/articles/1')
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
        .delete('/articles/1')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when controller returns article not found', async () => {
      // Arrange
      const articleId = 999;
      const controllerError = ERRORS.ARTICLE_NOT_FOUND;
      mockDeleteArticle.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete(`/articles/${articleId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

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
        .get('/articles/all')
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
        .get('/articles/all')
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
        .get('/articles/all')
        .expect(401);
    
      console.log(response);
      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });
  });

});
