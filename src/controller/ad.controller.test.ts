import { ERRORS, RequestError } from "../utils/error.ts";
import { Ad } from "../models/ad.model.ts";
import { err, ok } from "neverthrow";
import {
  createAd,
  getAllAds,
  getAdById,
  updateAd,
  deleteAd
} from "./ad.controller.ts";
import { IAdRepository } from "../repositories/ad.repository.ts";

// Mock the repository module
jest.mock("../repositories/ad.repository.ts", () => ({
  AdRepository: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

import { AdRepository } from "../repositories/ad.repository.ts";

// Import the mocked repository after mocking

// Get the mocked constructor
const mockAdRepository = AdRepository as jest.Mocked<IAdRepository>;


// Test data
const mockAd: Ad = {
  id: 1,
  type: "horizontal" as const,
  image_url: "https://example.com/ad1.jpg",
  title: "Test Advertisement",
  link_url: "https://example.com/ad1",
  description: "This is a test advertisement",
  created_at: new Date("2025-01-01T00:00:00.000Z"),
  updated_at: new Date("2025-01-01T00:00:00.000Z"),
} as Ad;

const mockAds: Ad[] = [
  mockAd,
  {
    ...mockAd,
    id: 2,
    type: "vertical" as const,
    title: "Test Advertisement 2",
    image_url: "https://example.com/ad2.jpg",
    link_url: "https://example.com/ad2",
  } as Ad,
  {
    ...mockAd,
    id: 3,
    type: "square" as const,
    title: "Test Advertisement 3",
    image_url: "https://example.com/ad3.jpg",
    link_url: "https://example.com/ad3",
  } as Ad,
];

describe("Ad Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createAd", () => {
    it("should successfully create a new advertisement and return the created ad", async () => {
      // Arrange
      const type = "horizontal";
      const image_url = "https://example.com/new-ad.jpg";
      const title = "New Advertisement";
      const link_url = "https://example.com/new-ad";
      const description = "This is a new advertisement";
      const newAd = { ...mockAd, id: 4, title, image_url, link_url, description };

      mockAdRepository.create.mockResolvedValue(ok(newAd));

      // Act
      const result = await createAd(type, image_url, title, link_url, description);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.type).toBe(type);
        expect(result.value.image_url).toBe(image_url);
        expect(result.value.title).toBe(title);
        expect(result.value.link_url).toBe(link_url);
        expect(result.value.description).toBe(description);
      }
    });

    it("should handle database error when creating ad", async () => {
      // Arrange
      const type = "horizontal";
      const image_url = "https://example.com/new-ad.jpg";
      const title = "New Advertisement";
      const link_url = "https://example.com/new-ad";
      const description = "This is a new advertisement";

      mockAdRepository.create.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await createAd(type, image_url, title, link_url, description);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getAllAds", () => {
    it("should successfully return all advertisements", async () => {
      // Arrange
      mockAdRepository.findAll.mockResolvedValue(ok(mockAds));

      // Act
      const result = await getAllAds();

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(mockAds);
        expect(result.value).toHaveLength(3);
        expect(result.value[0].id).toBe(1);
        expect(result.value[1].id).toBe(2);
        expect(result.value[2].id).toBe(3);
      }
    });

    it("should return empty array when no ads exist", async () => {
      // Arrange
      mockAdRepository.findAll.mockResolvedValue(ok([]));

      // Act
      const result = await getAllAds();

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual([]);
        expect(result.value).toHaveLength(0);
      }
    });

    it("should handle database error when getting all ads", async () => {
      // Arrange
      mockAdRepository.findAll.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getAllAds();

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getAdById", () => {
    it("should successfully return advertisement by ID", async () => {
      // Arrange
      const adId = 1;
      mockAdRepository.findById.mockResolvedValue(ok(mockAd));

      // Act
      const result = await getAdById(adId);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(mockAd);
        expect(result.value.id).toBe(adId);
        expect(result.value.title).toBe(mockAd.title);
        expect(result.value.type).toBe(mockAd.type);
      }
    });

    it("should return error when advertisement not found", async () => {
      // Arrange
      const adId = 999;
      mockAdRepository.findById.mockResolvedValue(err(ERRORS.AD_NOT_FOUND));

      // Act
      const result = await getAdById(adId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AD_NOT_FOUND);
      }
    });

    it("should handle database error when getting ad by ID", async () => {
      // Arrange
      const adId = 1;
      mockAdRepository.findById.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getAdById(adId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("updateAd", () => {
    it("should successfully update advertisement with all fields and return the updated ad", async () => {
      // Arrange
      const adId = 1;
      const type = "vertical" as const;
      const image_url = "https://example.com/updated-ad.jpg";
      const title = "Updated Advertisement";
      const link_url = "https://example.com/updated-ad";
      const description = "This is an updated advertisement";
      const updatedAd = { ...mockAd, type, image_url, title, link_url, description };

      mockAdRepository.findById.mockResolvedValue(ok(mockAd));
      mockAdRepository.update.mockResolvedValue(ok(updatedAd));

      // Act
      const result = await updateAd(adId, type, image_url, title, link_url, description);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.type).toBe(type);
        expect(result.value.image_url).toBe(image_url);
        expect(result.value.title).toBe(title);
        expect(result.value.link_url).toBe(link_url);
        expect(result.value.description).toBe(description);
      }
    });

    it("should successfully update advertisement with partial fields and return the updated ad", async () => {
      // Arrange
      const adId = 1;
      const title = "Partially Updated Advertisement";
      const updatedAd = { ...mockAd, title };

      mockAdRepository.findById.mockResolvedValue(ok(mockAd));
      mockAdRepository.update.mockResolvedValue(ok(updatedAd));

      // Act
      const result = await updateAd(adId, undefined, undefined, title);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.title).toBe(title);
        expect(result.value.type).toBe(mockAd.type); // Unchanged
        expect(result.value.image_url).toBe(mockAd.image_url); // Unchanged
      }
    });

    it("should return error when advertisement not found during update", async () => {
      // Arrange
      const adId = 999;
      const title = "Updated Advertisement";

      mockAdRepository.findById.mockResolvedValue(err(ERRORS.AD_NOT_FOUND));

      // Act
      const result = await updateAd(adId, undefined, undefined, title);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AD_NOT_FOUND);
      }
      expect(mockAdRepository.findById).toHaveBeenCalledWith(adId);
      expect(mockAdRepository.update).not.toHaveBeenCalled();
    });

    it("should handle database error when checking if ad exists during update", async () => {
      // Arrange
      const adId = 1;
      const title = "Updated Advertisement";

      mockAdRepository.findById.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await updateAd(adId, undefined, undefined, title);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });

    it("should handle database error during update operation", async () => {
      // Arrange
      const adId = 1;
      const title = "Updated Advertisement";

      mockAdRepository.findById.mockResolvedValue(ok(mockAd));
      mockAdRepository.update.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await updateAd(adId, undefined, undefined, title);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("deleteAd", () => {
    it("should successfully delete advertisement and return the deleted ad", async () => {
      // Arrange
      const adId = 1;
      mockAdRepository.findById.mockResolvedValue(ok(mockAd));
      mockAdRepository.delete.mockResolvedValue(ok(mockAd));

      // Act
      const result = await deleteAd(adId);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(mockAd);
        expect(result.value.id).toBe(adId);
      }
    });

    it("should return error when advertisement not found during deletion", async () => {
      // Arrange
      const adId = 999;
      mockAdRepository.findById.mockResolvedValue(err(ERRORS.AD_ALREADY_DELETED));

      // Act
      const result = await deleteAd(adId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AD_ALREADY_DELETED);
      }
    });

    it("should return error when advertisement is already deleted", async () => {
      // Arrange
      const adId = 1;
      mockAdRepository.findById.mockResolvedValue(err(ERRORS.AD_ALREADY_DELETED));

      // Act
      const result = await deleteAd(adId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AD_ALREADY_DELETED);
      }
    });

    it("should handle database error when checking if ad exists during deletion", async () => {
      // Arrange
      const adId = 1;
      mockAdRepository.findById.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await deleteAd(adId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });

    it("should handle database error during deletion operation", async () => {
      // Arrange
      const adId = 1;
      mockAdRepository.findById.mockResolvedValue(ok(mockAd));
      mockAdRepository.delete.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await deleteAd(adId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });
});
