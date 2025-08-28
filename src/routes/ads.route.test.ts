import request from 'supertest';
import express from 'express';
import adsRouter from './ads.route.ts';
import { ERRORS } from '@utils/error.ts';
import { ok, err } from 'neverthrow';
import { Ad } from '@models/ad.model.ts';

// Mock the ad controller
jest.mock('../controller/ad.controller.ts', () => ({
  createAd: jest.fn(),
  getAllAds: jest.fn(),
  getAdById: jest.fn(),
  updateAd: jest.fn(),
  deleteAd: jest.fn(),
}));

jest.mock('../config/env.ts', () => {
    return {
        JWT_SECRET: 'test-secret',
    }
})

// Import the mocked functions
import {
  createAd,
  getAllAds,
  getAdById,
  updateAd,
  deleteAd,
} from '../controller/ad.controller.ts';
import { JWT_SECRET } from '../config/env.ts';
import { createAuthToken, createExpiredAuthToken } from '@utils/jwt.ts';

const mockCreateAd = createAd as jest.MockedFunction<typeof createAd>;
const mockGetAllAds = getAllAds as jest.MockedFunction<typeof getAllAds>;
const mockGetAdById = getAdById as jest.MockedFunction<typeof getAdById>;
const mockUpdateAd = updateAd as jest.MockedFunction<typeof updateAd>;
const mockDeleteAd = deleteAd as jest.MockedFunction<typeof deleteAd>;

// Create test app
const app = express();
app.use(express.json());
app.use('/ads', adsRouter);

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

// Mock ad data
const mockAd: Ad = {
    id: 1,
    type: 'horizontal' as const,
    image_url: 'https://example.com/ad1.jpg',
    title: 'Test Ad',
    link_url: 'https://example.com',
    description: 'Test advertisement description',
    created_at: new Date('2025-01-01T00:00:00.000Z'),
    updated_at: new Date('2025-01-01T00:00:00.000Z'),
} as Ad;

describe('Ads Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /', () => {
    it('should successfully fetch all ads without authentication', async () => {
      // Arrange
      const mockAds: Ad[] = [
        mockAd,
        {
          ...mockAd,
          id: 2,
          type: 'vertical' as const,
          title: 'Test Ad 2',
        }
      ];
      
      mockGetAllAds.mockResolvedValue(ok(mockAds));

      // Act
      const response = await request(app)
        .get('/ads/')
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAds)));
      expect(response.body.message).toBe('Advertisements retrieved successfully');
    });

    it('should return error when controller returns an error', async () => {
      // Arrange
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      mockGetAllAds.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get('/ads/')
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });
  });

  describe('GET /:id', () => {
    it('should successfully fetch ad by ID without authentication', async () => {
      // Arrange
      const adId = 1;
      mockGetAdById.mockResolvedValue(ok(mockAd));

      // Act
      const response = await request(app)
        .get(`/ads/${adId}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAd)));
      expect(response.body.message).toBe('Advertisement retrieved successfully');
    });

    it('should return error when ad ID is not a number', async () => {
      // Act
      const response = await request(app)
        .get('/ads/invalid')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when ad ID is decimal', async () => {
      // Act
      const response = await request(app)
        .get('/ads/1.5')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
      expect(mockGetAdById).not.toHaveBeenCalled();
    });

    it('should return error when ad ID is negative', async () => {
      // Act
      const response = await request(app)
        .get('/ads/-1')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
      expect(mockGetAdById).not.toHaveBeenCalled();
    });

    it('should return error when ad ID is zero', async () => {
      // Act
      const response = await request(app)
        .get('/ads/0')
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
      expect(mockGetAdById).not.toHaveBeenCalled();
    });

    it('should return error when controller returns ad not found', async () => {
      // Arrange
      const adId = 999;
      const controllerError = ERRORS.AD_NOT_FOUND;
      mockGetAdById.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get(`/ads/${adId}`)
        .expect(404);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when controller returns internal server error', async () => {
      // Arrange
      const adId = 1;
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      mockGetAdById.mockResolvedValue(err(controllerError));

      // Act
      const response = await request(app)
        .get(`/ads/${adId}`)
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should handle large valid ID numbers', async () => {
      // Arrange
      const adId = 999999;
      mockGetAdById.mockResolvedValue(ok(mockAd));

      // Act
      const response = await request(app)
        .get(`/ads/${adId}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(mockAd)));
      expect(response.body.message).toBe('Advertisement retrieved successfully');
    });
  });

  describe('POST /', () => {
    it('should successfully create ad with all required fields', async () => {
      // Arrange
      const requestBody = {
        type: 'horizontal' as const,
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };
      const createdAd: Ad = { ...mockAd, ...requestBody };
      
      mockCreateAd.mockResolvedValue(ok(createdAd));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/ads/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(createdAd)));
      expect(response.body.message).toBe('Advertisement created successfully');
    });

    it('should return error when type is missing', async () => {
      // Arrange
      const requestBody = {
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/ads/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when image_url is missing', async () => {
      // Arrange
      const requestBody = {
        type: 'horizontal',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/ads/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when title is missing', async () => {
      // Arrange
      const requestBody = {
        type: 'horizontal',
        image_url: 'https://example.com/new-ad.jpg',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/ads/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when link_url is missing', async () => {
      // Arrange
      const requestBody = {
        type: 'horizontal',
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        description: 'New test advertisement description',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/ads/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when description is missing', async () => {
      // Arrange
      const requestBody = {
        type: 'horizontal',
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/ads/')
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
        .post('/ads/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when type is not string', async () => {
      // Arrange
      const requestBody = {
        type: 123,
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/ads/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when controller returns an error', async () => {
      // Arrange
      const requestBody = {
        type: 'horizontal',
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      
      mockCreateAd.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/ads/')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const requestBody = {
        type: 'horizontal',
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .post('/ads/')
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
        type: 'horizontal',
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };

      // Act
      const response = await request(app)
        .post('/ads/')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when authorization header is missing', async () => {
      // Arrange
      const requestBody = {
        type: 'horizontal',
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };

      // Act
      const response = await request(app)
        .post('/ads/')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when authorization header format is invalid', async () => {
      // Arrange
      const requestBody = {
        type: 'horizontal',
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };

      // Act
      const response = await request(app)
        .post('/ads/')
        .set('Authorization', 'InvalidFormat')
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
        type: 'horizontal',
        image_url: 'https://example.com/new-ad.jpg',
        title: 'New Test Ad',
        link_url: 'https://example.com/new',
        description: 'New test advertisement description',
      };
      
      const expiredToken = getExpiredAuthToken();

      // Act
      const response = await request(app)
        .post('/ads/')
        .set('Authorization', `Bearer ${expiredToken}`)
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.TOKEN_EXPIRED.code);
      expect(response.body.error.message).toBe(ERRORS.TOKEN_EXPIRED.message);
    });
  });

  describe('PUT /:id', () => {
    it('should successfully update ad with all fields', async () => {
      // Arrange
      const requestBody = {
        id: 1,
        type: 'vertical' as const,
        image_url: 'https://example.com/updated-ad.jpg',
        title: 'Updated Test Ad',
        link_url: 'https://example.com/updated',
        description: 'Updated test advertisement description',
      };
      const updatedAd: Ad = { ...mockAd, ...requestBody };
      
      mockUpdateAd.mockResolvedValue(ok(updatedAd));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/ads/1')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(updatedAd)));
      expect(response.body.message).toBe('Advertisement updated successfully');
    });

    it('should successfully update ad with only type', async () => {
      // Arrange
      const requestBody = {
        id: 1,
        type: 'square',
      };
      const updatedAd: Ad = { ...mockAd, type: 'square' as const };
      
      mockUpdateAd.mockResolvedValue(ok(updatedAd));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/ads/1')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(updatedAd)));
      expect(response.body.message).toBe('Advertisement updated successfully');
    });

    it('should successfully update ad with only title', async () => {
      // Arrange
      const requestBody = {
        id: 1,
        title: 'Updated Title Only',
      };
      const updatedAd: Ad = { ...mockAd, title: 'Updated Title Only' };
      
      mockUpdateAd.mockResolvedValue(ok(updatedAd));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/ads/1')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(updatedAd)));
    });

    it('should return error when ad ID in URL is not a number', async () => {
      // Arrange
      const requestBody = {
        id: 1,
        type: 'vertical',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/ads/invalid')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when ad ID in URL is decimal', async () => {
      // Arrange
      const requestBody = {
        id: 1,
        type: 'vertical',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/ads/1.5')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when request body is empty', async () => {
      // Arrange
      const requestBody = {};
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/ads/1')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when id field is missing in body', async () => {
      // Arrange
      const requestBody = {
        type: 'vertical',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/ads/1')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when id is not a number', async () => {
      // Arrange
      const requestBody = {
        id: 'invalid',
        type: 'vertical',
      };
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/ads/1')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
    });

    it('should return error when controller returns an error', async () => {
      // Arrange
      const requestBody = {
        id: 1,
        type: 'vertical',
      };
      const controllerError = ERRORS.AD_NOT_FOUND;
      
      mockUpdateAd.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/ads/1')
        .set('Authorization', `Bearer ${token}`)
        .send(requestBody)
        .expect(404);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const requestBody = {
        id: 1,
        type: 'vertical',
      };
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .put('/ads/1')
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
        id: 1,
        type: 'vertical',
      };

      // Act
      const response = await request(app)
        .put('/ads/1')
        .send(requestBody)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });
  });

  describe('DELETE /:id', () => {
    it('should successfully delete ad', async () => {
      // Arrange
      const deletedAd: Ad = mockAd;
      mockDeleteAd.mockResolvedValue(ok(deletedAd));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/ads/1')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(JSON.parse(JSON.stringify(deletedAd)));
      expect(response.body.message).toBe('Advertisement deleted successfully');
    });

    it('should return error when ad ID is not a number', async () => {
      // Arrange
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/ads/invalid')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when ad ID is decimal', async () => {
      // Arrange
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/ads/1.5')
        .set('Authorization', `Bearer ${token}`)
        .expect(400);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.INVALID_PARAMS.code);
      expect(response.body.error.message).toBe(ERRORS.INVALID_PARAMS.message);
    });

    it('should return error when controller returns ad not found', async () => {
      // Arrange
      const controllerError = ERRORS.AD_NOT_FOUND;
      mockDeleteAd.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/ads/999')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when controller returns internal server error', async () => {
      // Arrange
      const controllerError = ERRORS.INTERNAL_SERVER_ERROR;
      mockDeleteAd.mockResolvedValue(err(controllerError));
      const token = getAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/ads/1')
        .set('Authorization', `Bearer ${token}`)
        .expect(500);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(controllerError.code);
      expect(response.body.error.message).toBe(controllerError.message);
    });

    it('should return error when user is not admin', async () => {
      // Arrange
      const token = getNonAdminAuthToken();

      // Act
      const response = await request(app)
        .delete('/ads/1')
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
        .delete('/ads/1')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when authorization header is missing', async () => {
      // Act
      const response = await request(app)
        .delete('/ads/1')
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.UNAUTHORIZED.code);
      expect(response.body.error.message).toBe(ERRORS.UNAUTHORIZED.message);
    });

    it('should return error when authorization header format is invalid', async () => {
      // Act
      const response = await request(app)
        .delete('/ads/1')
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
        .delete('/ads/1')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);

      // Assert
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(ERRORS.TOKEN_EXPIRED.code);
      expect(response.body.error.message).toBe(ERRORS.TOKEN_EXPIRED.message);
    });
  });

});
