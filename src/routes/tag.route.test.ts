import request from 'supertest';
import express from 'express';
import tagRouter from './tag.route';
import { ERRORS } from '@utils/error';
import { ok, err } from 'neverthrow';
import { errorHandler } from '@middleware/error.middleware';

// Mock the tag controller
jest.mock('@controller/tag.controller', () => ({
  getTrendingTags: jest.fn(),
}));

// Mock the cache middleware
jest.mock('@middleware/cache.middleware', () => ({
  cacheMiddleware: jest.fn(() => (req: any, res: any, next: any) => next()),
}));

// Import the mocked functions
import { getTrendingTags } from '@controller/tag.controller';

const mockGetTrendingTags = getTrendingTags as jest.MockedFunction<typeof getTrendingTags>;

// Create test app
const app = express();
app.use(express.json());
app.use('/tag', tagRouter);
app.use(errorHandler);

// Mock data
const mockTrendingTags = [
  'Technology',
  'Health',
  'Sports',
  'Politics',
  'Entertainment'
];

describe('Tag Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /trending', () => {
    it('should successfully fetch trending tags', async () => {
      // Arrange
      mockGetTrendingTags.mockResolvedValue(ok(mockTrendingTags));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockTrendingTags);
      expect(response.body.message).toBe('Trending tags fetched successfully');
      expect(response.body.timestamp).toBeDefined();
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should return empty array when no trending tags exist', async () => {
      // Arrange
      const emptyTags: string[] = [];
      mockGetTrendingTags.mockResolvedValue(ok(emptyTags));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual([]);
      expect(response.body.message).toBe('Trending tags fetched successfully');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBe(0);
    });

    it('should return correct response format with single tag', async () => {
      // Arrange
      const singleTag = ['Technology'];
      mockGetTrendingTags.mockResolvedValue(ok(singleTag));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(singleTag);
      expect(response.body.data.length).toBe(1);
      expect(typeof response.body.data[0]).toBe('string');
    });

    it('should return error when controller returns database error', async () => {
      // Arrange
      const controllerError = ERRORS.DATABASE_ERROR;
      mockGetTrendingTags.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
      expect(response.body.timestamp).toBeDefined();
    });

    it('should return error when controller returns internal server error', async () => {
      // Arrange
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      mockGetTrendingTags.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when controller returns unhandled error', async () => {
      // Arrange
      const controllerError = ERRORS.UNHANDLED_ERROR;
      mockGetTrendingTags.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should verify controller is called once', async () => {
      // Arrange
      mockGetTrendingTags.mockResolvedValue(ok(mockTrendingTags));

      // Act
      await request(app)
        .get('/tag/trending')
        .expect(200);

      // Assert
      expect(mockGetTrendingTags).toHaveBeenCalledTimes(1);
      expect(mockGetTrendingTags).toHaveBeenCalledWith();
    });

    it('should handle large number of trending tags', async () => {
      // Arrange
      const largeTrendingTags = Array.from({ length: 100 }, (_, i) => `Tag${i + 1}`);
      mockGetTrendingTags.mockResolvedValue(ok(largeTrendingTags));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(largeTrendingTags);
      expect(response.body.data.length).toBe(100);
      expect(response.body.message).toBe('Trending tags fetched successfully');
    });

    it('should handle tags with special characters', async () => {
      // Arrange
      const specialTags = [
        'C++',
        'Node.js',
        'React/Redux',
        'AI & ML',
        'Front-end Development'
      ];
      mockGetTrendingTags.mockResolvedValue(ok(specialTags));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(specialTags);
      expect(response.body.data.every((tag: string) => typeof tag === 'string')).toBe(true);
    });

    it('should handle Unicode tag names', async () => {
      // Arrange
      const unicodeTags = [
        'Technology 🚀',
        'Health 💪',
        'Sports ⚽',
        'Science 🔬',
        'Art 🎨'
      ];
      mockGetTrendingTags.mockResolvedValue(ok(unicodeTags));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(unicodeTags);
      expect(response.body.message).toBe('Trending tags fetched successfully');
    });

    it('should maintain correct response structure for trending tags', async () => {
      // Arrange
      mockGetTrendingTags.mockResolvedValue(ok(mockTrendingTags));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(200);

      // Assert
      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body.success).toBe(true);
      expect(typeof response.body.message).toBe('string');
      expect(typeof response.body.timestamp).toBe('string');
    });
  });

  describe('Error Response Format', () => {
    it('should return consistent error response format', async () => {
      // Arrange
      const controllerError = ERRORS.DATABASE_ERROR;
      mockGetTrendingTags.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get('/tag/trending')
        .expect(500);

      // Assert
      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body.success).toBe(false);
      expect(response.body.error).toHaveProperty('code');
      expect(response.body.error).toHaveProperty('message');
      expect(typeof response.body.error.code).toBe('number');
      expect(typeof response.body.error.message).toBe('string');
      expect(typeof response.body.timestamp).toBe('string');
    });
  });

  describe('HTTP Method Validation', () => {
    it('should not support POST method on trending endpoint', async () => {
      // Act
      const response = await request(app)
        .post('/tag/trending')
        .expect(404);

      // Assert
      // Express returns 404 for unsupported methods on existing routes
      expect(response.status).toBe(404);
    });

    it('should not support PUT method on trending endpoint', async () => {
      // Act
      const response = await request(app)
        .put('/tag/trending')
        .expect(404);

      // Assert
      expect(response.status).toBe(404);
    });

    it('should not support DELETE method on trending endpoint', async () => {
      // Act
      const response = await request(app)
        .delete('/tag/trending')
        .expect(404);

      // Assert
      expect(response.status).toBe(404);
    });

    it('should not support PATCH method on trending endpoint', async () => {
      // Act
      const response = await request(app)
        .patch('/tag/trending')
        .expect(404);

      // Assert
      expect(response.status).toBe(404);
    });
  });

  describe('Route Accessibility', () => {
    it('should be accessible without authentication', async () => {
      // Arrange
      mockGetTrendingTags.mockResolvedValue(ok(mockTrendingTags));

      // Act - No authorization header provided
      const response = await request(app)
        .get('/tag/trending')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockTrendingTags);
    });

    it('should work with invalid authorization header', async () => {
      // Arrange
      mockGetTrendingTags.mockResolvedValue(ok(mockTrendingTags));

      // Act - Invalid authorization header should not affect public endpoint
      const response = await request(app)
        .get('/tag/trending')
        .set('Authorization', 'Invalid Bearer Token')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockTrendingTags);
    });
  });
});
