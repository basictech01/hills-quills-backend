import request from 'supertest';
import express from 'express';
import webStoryRouter from './web-story.route';
import { ERRORS } from '@utils/error';
import { ok, err } from 'neverthrow';
import { WebStory, WebStoryView, Slide } from '@models/web_story.model';
import { Status } from '../types/status';
import { Region } from '../types/region';
import { Category } from '../types/category';
import { errorHandler } from '@middleware/error.middleware';

// Mock the web story controller
jest.mock('@controller/web-story.controller', () => ({
  createWebStory: jest.fn(),
  deleteWebStory: jest.fn(),
  getAllStories: jest.fn(),
  getApprovedGarhwalStories: jest.fn(),
  getPublicWebStory: jest.fn(),
  getSlidesByWebStoryId: jest.fn(),
  getTagsForWebStory: jest.fn(),
  updateStoryStatus: jest.fn(),
  getApprovedKumaonStories: jest.fn(),
  updateWebStory: jest.fn(),
  deleteWebStorySlides: jest.fn(),
  addWebStorySlides: jest.fn(),
  updateWebStorySlide: jest.fn(),
}));

// Mock auth middleware
jest.mock('@middleware/auth.middleware', () => ({
  authenticate: jest.fn((req: any, res: any, next: any) => {
    if (!req.headers.authorization) {
      return res.status(401).json({
        success: false,
        error: { code: 20005, message: 'Unauthorized access' },
        timestamp: new Date().toISOString()
      });
    }
    
    const token = req.headers.authorization.replace('Bearer ', '');
    if (token === 'expired-token') {
      return res.status(401).json({
        success: false,
        error: { code: 20003, message: 'Authentication token has expired' },
        timestamp: new Date().toISOString()
      });
    }
    
    // Mock user data
    if (token === 'admin-token') {
      req.user = { id: 1, is_admin: true, email: 'admin@test.com' };
    } else if (token === 'author-token') {
      req.user = { id: 2, is_admin: false, email: 'author@test.com' };
    }
    
    next();
  }),
  requireAdmin: jest.fn((req: any, res: any, next: any) => {
    if (!req.user?.is_admin) {
      return res.status(403).json({
        success: false,
        error: { code: 20007, message: 'Admin access required' },
        timestamp: new Date().toISOString()
      });
    }
    next();
  }),
}));

// Mock validate request middleware
jest.mock('@middleware/validate-request.middleware', () => {
  return jest.fn(() => (req: any, res: any, next: any) => next());
});

// Import the mocked functions
import {
  createWebStory,
  deleteWebStory,
  getAllStories,
  getApprovedGarhwalStories,
  getPublicWebStory,
  getSlidesByWebStoryId,
  getTagsForWebStory,
  updateStoryStatus,
  getApprovedKumaonStories,
  updateWebStory,
  deleteWebStorySlides,
  addWebStorySlides,
  updateWebStorySlide,
} from '@controller/web-story.controller';

const mockCreateWebStory = createWebStory as jest.MockedFunction<typeof createWebStory>;
const mockDeleteWebStory = deleteWebStory as jest.MockedFunction<typeof deleteWebStory>;
const mockGetAllStories = getAllStories as jest.MockedFunction<typeof getAllStories>;
const mockGetApprovedGarhwalStories = getApprovedGarhwalStories as jest.MockedFunction<typeof getApprovedGarhwalStories>;
const mockGetPublicWebStory = getPublicWebStory as jest.MockedFunction<typeof getPublicWebStory>;
const mockGetSlidesByWebStoryId = getSlidesByWebStoryId as jest.MockedFunction<typeof getSlidesByWebStoryId>;
const mockGetTagsForWebStory = getTagsForWebStory as jest.MockedFunction<typeof getTagsForWebStory>;
const mockUpdateStoryStatus = updateStoryStatus as jest.MockedFunction<typeof updateStoryStatus>;
const mockGetApprovedKumaonStories = getApprovedKumaonStories as jest.MockedFunction<typeof getApprovedKumaonStories>;
const mockUpdateWebStory = updateWebStory as jest.MockedFunction<typeof updateWebStory>;
const mockDeleteWebStorySlides = deleteWebStorySlides as jest.MockedFunction<typeof deleteWebStorySlides>;
const mockAddWebStorySlides = addWebStorySlides as jest.MockedFunction<typeof addWebStorySlides>;
const mockUpdateWebStorySlide = updateWebStorySlide as jest.MockedFunction<typeof updateWebStorySlide>;

// Create test app
const app = express();
app.use(express.json());
app.use('/web-story', webStoryRouter);
app.use(errorHandler);

// Helper functions for tokens
function getAdminAuthToken() {
  return 'admin-token';
}

function getAuthorAuthToken() {
  return 'author-token';
}

function getExpiredAuthToken() {
  return 'expired-token';
}

// Mock data
const mockWebStory: WebStory = {
  id: 1,
  author_id: 1,
  title: 'Test Web Story',
  cover_image_url: 'https://example.com/cover.jpg',
  status: 'draft',
  region: 'Dehradun',
  category: 'tourism',
  rejection_reason: null,
  created_at: new Date('2025-01-01T00:00:00.000Z'),
  updated_at: new Date('2025-01-01T00:00:00.000Z'),
} as WebStory;

const mockSlide: Slide = {
  id: 1,
  web_story_id: 1,
  image_url: 'https://example.com/slide1.jpg',
  caption: 'Test slide caption',
  slide_order: 1,
  duration: 5,
} as Slide;

const mockWebStoryView: WebStoryView = {
  id: 1,
  title: 'Test Web Story',
  author_id: 1,
  cover_image_url: 'https://example.com/cover.jpg',
  region: 'Dehradun',
  category: 'tourism',
  rejection_reason: null,
  updated_at: new Date('2025-01-01T00:00:00.000Z'),
  slides: [mockSlide],
  tags: ['test', 'story'],
};

const mockWebStories = [mockWebStory];

describe('Web Story Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /all', () => {
    it('should successfully fetch all web stories with admin authentication', async () => {
      // Arrange
      mockGetAllStories.mockResolvedValue(ok(mockWebStories));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/web-story/all?cursor=1&limit=10')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockWebStories)));
      expect(response.body.message).toBe('Articles fetched successfully');
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .get('/web-story/all')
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
        .get('/web-story/all')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });
  });

  describe('GET /approved/latest', () => {
    it('should successfully fetch latest approved web stories without authentication', async () => {
      // Arrange
      mockGetAllStories.mockResolvedValue(ok(mockWebStories));

      // Act
      const response = await request(app)
        .get('/web-story/approved/latest?cursor=1&limit=10')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockWebStories)));
      expect(response.body.message).toBe('Articles fetched successfully');
    });

    it('should return error when controller returns an error', async () => {
      // Arrange
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      mockGetAllStories.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get('/web-story/approved/latest?cursor=1&limit=10')
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('GET /approved/garhwal', () => {
    it('should successfully fetch approved Garhwal web stories', async () => {
      // Arrange
      mockGetApprovedGarhwalStories.mockResolvedValue(ok(mockWebStories));

      // Act
      const response = await request(app)
        .get('/web-story/approved/garhwal?cursor=1&limit=10')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockWebStories)));
      expect(response.body.message).toBe('Web stories fetched successfully');
    });

    it('should return error when controller returns database error', async () => {
      // Arrange
      const controllerError = ERRORS.DATABASE_ERROR;
      mockGetApprovedGarhwalStories.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get('/web-story/approved/garhwal')
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('GET /approved/kumaon', () => {
    it('should successfully fetch approved Kumaon web stories', async () => {
      // Arrange
      mockGetApprovedKumaonStories.mockResolvedValue(ok(mockWebStories));

      // Act
      const response = await request(app)
        .get('/web-story/approved/kumaon?cursor=1&limit=10')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockWebStories)));
      expect(response.body.message).toBe('Web stories fetched successfully');
    });
  });

  describe('GET /tags/:id', () => {
    it('should successfully fetch tags for web story with admin authentication', async () => {
      // Arrange
      const mockTags = ['tag1', 'tag2', 'tag3'];
      mockGetTagsForWebStory.mockResolvedValue(ok(mockTags));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/web-story/tags/1')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockTags);
      expect(response.body.message).toBe('Tags fetched successfully');
    });

    it('should return error when ID is invalid', async () => {
      // Arrange
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .get('/web-story/tags/invalid')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .get('/web-story/tags/1')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.ADMIN_ONLY_ROUTE.code);
    });
  });

  describe('GET /slides/:id', () => {
    it('should successfully fetch slides for web story without authentication', async () => {
      // Arrange
      const mockSlides = [mockSlide];
      mockGetSlidesByWebStoryId.mockResolvedValue(ok(mockSlides));

      // Act
      const response = await request(app)
        .get('/web-story/slides/1')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockSlides)));
      expect(response.body.message).toBe('Slides fetched successfully');
    });

    it('should return error when ID is zero', async () => {
      // Act
      const response = await request(app)
        .get('/web-story/slides/0')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
    });

    it('should return error when ID is negative', async () => {
      // Act
      const response = await request(app)
        .get('/web-story/slides/-1')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
    });
  });

  describe('GET /:id', () => {
    it('should successfully fetch web story by ID without authentication', async () => {
      // Arrange
      mockGetPublicWebStory.mockResolvedValue(ok(mockWebStoryView));

      // Act
      const response = await request(app)
        .get('/web-story/1')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockWebStoryView)));
      expect(response.body.message).toBe('Slides fetched successfully');
    });

    it('should return error when web story not found', async () => {
      // Arrange
      const controllerError = ERRORS.RESOURCE_NOT_FOUND;
      mockGetPublicWebStory.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get('/web-story/999')
        .expect(404);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when ID is invalid', async () => {
      // Act
      const response = await request(app)
        .get('/web-story/invalid')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
    });
  });

  describe('POST /', () => {
    const validCreateRequest = {
      authorId: 1,
      title: 'New Web Story',
      cover_image_url: 'https://example.com/cover.jpg',
      status: Status.Draft,
      tags: ['test', 'story'],
      region: Region.Dehradun,
      category: Category.Tourism,
      slides: [
        {
          image_url: 'https://example.com/slide1.jpg',
          caption: 'Slide 1',
          slide_order: 1,
          duration: 5
        }
      ]
    };

    it('should successfully create web story with authentication', async () => {
      // Arrange
      mockCreateWebStory.mockResolvedValue(ok(mockWebStory));
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .post('/web-story/')
        .set('Authorization', `Bearer ${token}`)
        .send(validCreateRequest)
        .expect(201);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockWebStory)));
      expect(response.body.message).toBe('Web story created successfully');
    });

    it('should return error when user is not authenticated', async () => {
      // Act
      const response = await request(app)
        .post('/web-story/')
        .send(validCreateRequest)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
    });

    it('should return error when controller returns an error', async () => {
      // Arrange
      const controllerError = ERRORS.VALIDATION_ERROR;
      mockCreateWebStory.mockResolvedValue(err(controllerError));
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .post('/web-story/')
        .set('Authorization', `Bearer ${token}`)
        .send(validCreateRequest)
        .expect(422);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('POST /:id/delete_slides', () => {
    const validDeleteSlidesRequest = {
      slide_ids: [1, 2, 3]
    };

    it('should successfully delete slides with authentication', async () => {
      // Arrange
      const deletedSlides = [mockSlide];
      mockDeleteWebStorySlides.mockResolvedValue(ok(deletedSlides));
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .post('/web-story/1/delete_slides')
        .set('Authorization', `Bearer ${token}`)
        .send(validDeleteSlidesRequest)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(deletedSlides)));
      expect(response.body.message).toBe('Slides deleted successfully');
    });

    it('should return error when web story ID is invalid', async () => {
      // Arrange
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .post('/web-story/invalid/delete_slides')
        .set('Authorization', `Bearer ${token}`)
        .send(validDeleteSlidesRequest)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
    });

    it('should return error when user is not authenticated', async () => {
      // Act
      const response = await request(app)
        .post('/web-story/1/delete_slides')
        .send(validDeleteSlidesRequest)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
    });
  });

  describe('POST /:id/add_slides', () => {
    const validAddSlidesRequest = {
      slides: [
        {
          image_url: 'https://example.com/new-slide.jpg',
          caption: 'New slide',
          slide_order: 2,
          duration: 7
        }
      ]
    };

    it('should successfully add slides with authentication', async () => {
      // Arrange
      mockAddWebStorySlides.mockResolvedValue(ok([mockSlide]));
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .post('/web-story/1/add_slides')
        .set('Authorization', `Bearer ${token}`)
        .send(validAddSlidesRequest)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Slides added successfully');
    });

    it('should return error when web story ID is zero', async () => {
      // Arrange
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .post('/web-story/0/add_slides')
        .set('Authorization', `Bearer ${token}`)
        .send(validAddSlidesRequest)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
    });
  });

  describe('PUT /:id/status', () => {
    const validStatusUpdateRequest = {
      status: Status.Approved
    };

    it('should successfully update web story status with authentication', async () => {
      // Arrange
      mockUpdateStoryStatus.mockResolvedValue(ok(mockWebStory));
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .put('/web-story/1/status')
        .set('Authorization', `Bearer ${token}`)
        .send(validStatusUpdateRequest)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockWebStory)));
      expect(response.body.message).toBe('Article status updated successfully');
    });

    it('should successfully update status with rejection reason', async () => {
      // Arrange
      const requestWithRejection = {
        status: Status.Rejected,
        rejection_reason: 'Content quality issues'
      };
      mockUpdateStoryStatus.mockResolvedValue(ok(mockWebStory));
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .put('/web-story/1/status')
        .set('Authorization', `Bearer ${token}`)
        .send(requestWithRejection)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Article status updated successfully');
    });

    it('should return error when web story ID is invalid', async () => {
      // Arrange
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .put('/web-story/invalid/status')
        .set('Authorization', `Bearer ${token}`)
        .send(validStatusUpdateRequest)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
    });
  });

  describe('PUT /:id', () => {
    const validUpdateRequest = {
      title: 'Updated Web Story Title',
      cover_image_url: 'https://example.com/updated-cover.jpg',
      status: Status.Pending,
      tags: ['updated', 'tags'],
      region: Region.Nainital,
      category: Category.Culture
    };

    it('should successfully update web story with authentication', async () => {
      // Arrange
      mockUpdateWebStory.mockResolvedValue(ok(mockWebStory));
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .put('/web-story/1')
        .set('Authorization', `Bearer ${token}`)
        .send(validUpdateRequest)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockWebStory)));
      expect(response.body.message).toBe('Web story updated successfully');
    });

    it('should return error when web story ID is negative', async () => {
      // Arrange
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .put('/web-story/-1')
        .set('Authorization', `Bearer ${token}`)
        .send(validUpdateRequest)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
    });

    it('should return error when user is not authenticated', async () => {
      // Act
      const response = await request(app)
        .put('/web-story/1')
        .send(validUpdateRequest)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
    });
  });

  describe('PUT /slides/:id', () => {
    const validSlideUpdateRequest = {
      image_url: 'https://example.com/updated-slide.jpg',
      caption: 'Updated slide caption',
      slide_order: 2,
      duration: 8
    };

    it('should successfully update web story slide with authentication', async () => {
      // Arrange
      mockUpdateWebStorySlide.mockResolvedValue(ok(mockSlide));
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .put('/web-story/slides/1')
        .set('Authorization', `Bearer ${token}`)
        .send(validSlideUpdateRequest)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockSlide)));
      expect(response.body.message).toBe('Web story updated successfully');
    });

    it('should return error when slide ID is invalid', async () => {
      // Arrange
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .put('/web-story/slides/invalid')
        .set('Authorization', `Bearer ${token}`)
        .send(validSlideUpdateRequest)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
    });
  });

  describe('DELETE /:id', () => {
    it('should successfully delete web story with admin authentication', async () => {
      // Arrange
      mockDeleteWebStory.mockResolvedValue(ok(mockWebStory));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/web-story/1')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockWebStory)));
      expect(response.body.message).toBe('Article deleted successfully');
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getAuthorAuthToken();

      // Act
      const response = await request(app)
        .delete('/web-story/1')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.ADMIN_ONLY_ROUTE.code);
    });

    it('should return error when web story ID is invalid', async () => {
      // Arrange
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/web-story/invalid')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
    });

    it('should return error when user is not authenticated', async () => {
      // Act
      const response = await request(app)
        .delete('/web-story/1')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
    });

    it('should return error when controller returns resource not found', async () => {
      // Arrange
      const controllerError = ERRORS.RESOURCE_NOT_FOUND;
      mockDeleteWebStory.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/web-story/999')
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
        .get('/web-story/all')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.TOKEN_EXPIRED.code);
      expect(response.body.error.message).toBe(ERRORS.TOKEN_EXPIRED.message);
    });

  });

  describe('Response Format Validation', () => {
    it('should return consistent success response format', async () => {
      // Arrange
      mockGetPublicWebStory.mockResolvedValue(ok(mockWebStoryView));

      // Act
      const response = await request(app)
        .get('/web-story/1')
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

    it('should return consistent error response format', async () => {
      // Arrange
      const controllerError = ERRORS.RESOURCE_NOT_FOUND;
      mockGetPublicWebStory.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get('/web-story/999')
        .expect(404);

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
});
