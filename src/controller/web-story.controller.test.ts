import { ERRORS, RequestError } from "../utils/error.ts";
import { WebStory, WebStoryView, Slide } from "../models/web_story.model.ts";
import { Tag } from "../models/tag.model.ts";
import { err, ok } from "neverthrow";
import { Status } from "../types/status.ts";
import { Region } from "../types/region.ts";
import { Category } from "../types/category.ts";
import {
  getAllStories,
  createWebStory,
  updateStoryStatus,
  deleteWebStory,
  getTagsForWebStory,
  getSlidesByWebStoryId,
  getPublicWebStory,
  getApprovedGarhwalStories,
  getApprovedKumaonStories,
  updateWebStory,
  deleteWebStorySlides,
  addWebStorySlides,
  updateWebStorySlide,
} from "./web-story.controller.ts";
import { IWebStoryRepository } from "../repositories/web-story.repository.ts";

// Mock the repository module
jest.mock("../repositories/web-story.repository.ts", () => ({
  WebStoryRepository: {
    getWebStories: jest.fn(),
    createWebStory: jest.fn(),
    getWebStoryById: jest.fn(),
    createSlide: jest.fn(),
    getSlideByID: jest.fn(),
    addTagsToWebStory: jest.fn(),
    updateWebStoryStatus: jest.fn(),
    deleteWebStory: jest.fn(),
    getSlidesByWebStoryId: jest.fn(),
    deleteSlidesById: jest.fn(),
    getWebStoryTags: jest.fn(),
    getWebStoriesForRegions: jest.fn(),
    updateTagsForWebStory: jest.fn(),
    updateWebStory: jest.fn(),
    getSlidesByIds: jest.fn(),
    deleteSlidesByIds: jest.fn(),
    updateSlide: jest.fn(),
  },
}));

import { WebStoryRepository } from "../repositories/web-story.repository.ts";

// Get the mocked instances
const mockWebStoryRepository = WebStoryRepository as unknown as jest.Mocked<IWebStoryRepository>;

// Test data
const mockWebStory: WebStory = {
  id: 1,
  author_id: 1,
  title: "Test Web Story",
  cover_image_url: "https://example.com/cover.jpg",
  status: "draft",
  region: Region.Dehradun,
  category: Category.Tourism,
  rejection_reason: null,
  created_at: new Date("2025-01-01T00:00:00.000Z"),
  updated_at: new Date("2025-01-01T00:00:00.000Z"),
} as WebStory;

const mockApprovedWebStory: WebStory = {
  ...mockWebStory,
  id: 2,
  status: "approved",
  title: "Approved Web Story",
} as WebStory;

const mockSlide: Slide = {
  id: 1,
  web_story_id: 1,
  image_url: "https://example.com/slide1.jpg",
  caption: "Test slide caption",
  slide_order: 1,
  duration: 5,
} as Slide;

const mockSlides: Slide[] = [
  mockSlide,
  {
    ...mockSlide,
    id: 2,
    slide_order: 2,
    caption: "Second slide caption",
  } as Slide,
];

const mockTag: Tag = {
  id: 1,
  name: "nature",
} as Tag;

const mockTags: Tag[] = [
  mockTag,
  {
    id: 2,
    name: "adventure",
  } as Tag,
];

const mockWebStoryView: WebStoryView = {
  id: mockWebStory.id,
  title: mockWebStory.title,
  author_id: mockWebStory.author_id,
  cover_image_url: mockWebStory.cover_image_url,
  region: mockWebStory.region,
  rejection_reason: mockWebStory.rejection_reason,
  category: mockWebStory.category,
  updated_at: mockWebStory.updated_at,
  slides: mockSlides,
  tags: ["nature", "adventure"],
};

describe("Web Story Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getAllStories", () => {
    it("should successfully return paginated web stories", async () => {
      // Arrange
      const cursor = 100;
      const limit = 10;
      const mockStories = [mockWebStory, mockApprovedWebStory];

      mockWebStoryRepository.getWebStories.mockResolvedValue(ok(mockStories));

      // Act
      const result = await getAllStories(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(mockStories);
        expect(result.value).toHaveLength(2);
      }
      expect(mockWebStoryRepository.getWebStories).toHaveBeenCalledWith(cursor, limit);
    });

    it("should handle database error when fetching stories", async () => {
      // Arrange
      const cursor = 100;
      const limit = 10;

      mockWebStoryRepository.getWebStories.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getAllStories(cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("createWebStory", () => {
    it("should successfully create web story with slides and tags", async () => {
      // Arrange
      const authorId = 1;
      const title = "New Web Story";
      const coverImageUrl = "https://example.com/new-cover.jpg";
      const status = Status.Draft;
      const region = Region.Nainital;
      const category = Category.Culture;
      const slides = [
        { image_url: "https://example.com/slide1.jpg", caption: "Slide 1", slide_order: 1, duration: 5 },
        { image_url: "https://example.com/slide2.jpg", caption: "Slide 2", slide_order: 2, duration: 7 },
      ];
      const tags = ["mountains", "culture"];

      const newWebStory = { ...mockWebStory, id: 3, title, cover_image_url: coverImageUrl, region, category };

      mockWebStoryRepository.createWebStory.mockResolvedValue(ok(newWebStory));
      mockWebStoryRepository.createSlide.mockResolvedValue(ok(mockSlide));
      mockWebStoryRepository.addTagsToWebStory.mockResolvedValue(ok(mockTags));

      // Act
      const result = await createWebStory(authorId, title, coverImageUrl, status, region, category, slides, tags);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.title).toBe(title);
        expect(result.value.cover_image_url).toBe(coverImageUrl);
        expect(result.value.region).toBe(region);
        expect(result.value.category).toBe(category);
      }
      expect(mockWebStoryRepository.createWebStory).toHaveBeenCalledWith(authorId, title, coverImageUrl, status, region, category);
      expect(mockWebStoryRepository.createSlide).toHaveBeenCalledTimes(2);
      expect(mockWebStoryRepository.addTagsToWebStory).toHaveBeenCalledWith(newWebStory.id, tags);
    });

    it("should handle database error when creating web story", async () => {
      // Arrange
      const authorId = 1;
      const title = "New Web Story";
      const coverImageUrl = "https://example.com/new-cover.jpg";
      const status = Status.Draft;
      const region = Region.Nainital;
      const category = Category.Culture;
      const slides: { image_url: string; caption: string; slide_order: number; duration: number }[] = [];
      const tags: string[] = [];

      mockWebStoryRepository.createWebStory.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await createWebStory(authorId, title, coverImageUrl, status, region, category, slides, tags);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });

    it("should handle error when adding tags fails", async () => {
      // Arrange
      const authorId = 1;
      const title = "New Web Story";
      const coverImageUrl = "https://example.com/new-cover.jpg";
      const status = Status.Draft;
      const region = Region.Nainital;
      const category = Category.Culture;
      const slides: { image_url: string; caption: string; slide_order: number; duration: number }[] = [];
      const tags = ["mountains"];

      const newWebStory = { ...mockWebStory, id: 3, title };

      mockWebStoryRepository.createWebStory.mockResolvedValue(ok(newWebStory));
      mockWebStoryRepository.addTagsToWebStory.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await createWebStory(authorId, title, coverImageUrl, status, region, category, slides, tags);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("updateStoryStatus", () => {
    it("should successfully update story status to approved", async () => {
      // Arrange
      const id = 1;
      const status = Status.Approved;
      const updatedStory = { ...mockWebStory, status: "approved" as const } as WebStory;

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(ok(mockWebStory));
      mockWebStoryRepository.updateWebStoryStatus.mockResolvedValue(ok(updatedStory));

      // Act
      const result = await updateStoryStatus(id, status);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.status).toBe("approved");
      }
      expect(mockWebStoryRepository.updateWebStoryStatus).toHaveBeenCalledWith(id, status, null);
    });

    it("should successfully update story status to rejected with reason", async () => {
      // Arrange
      const id = 1;
      const status = Status.Rejected;
      const rejectionReason = "Content not suitable";
      const updatedStory = { ...mockWebStory, status: "rejected" as const, rejection_reason: rejectionReason } as WebStory;

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(ok(mockWebStory));
      mockWebStoryRepository.updateWebStoryStatus.mockResolvedValue(ok(updatedStory));

      // Act
      const result = await updateStoryStatus(id, status, rejectionReason);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.status).toBe("rejected");
        expect(result.value.rejection_reason).toBe(rejectionReason);
      }
      expect(mockWebStoryRepository.updateWebStoryStatus).toHaveBeenCalledWith(id, status, rejectionReason);
    });

    it("should return error when rejecting without reason", async () => {
      // Arrange
      const id = 1;
      const status = Status.Rejected;

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(ok(mockWebStory));

      // Act
      const result = await updateStoryStatus(id, status);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.REJECTION_REASON_REQUIRED);
      }
    });

    it("should return error when rejecting with empty reason", async () => {
      // Arrange
      const id = 1;
      const status = Status.Rejected;
      const rejectionReason = "   ";

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(ok(mockWebStory));

      // Act
      const result = await updateStoryStatus(id, status, rejectionReason);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.REJECTION_REASON_REQUIRED);
      }
    });

    it("should return error when web story not found", async () => {
      // Arrange
      const id = 999;
      const status = Status.Approved;

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(err(ERRORS.WEB_STORY_NOT_FOUND));

      // Act
      const result = await updateStoryStatus(id, status);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.WEB_STORY_NOT_FOUND);
      }
    });
  });

  describe("deleteWebStory", () => {
    it("should successfully delete web story and its slides", async () => {
      // Arrange
      const id = 1;

      mockWebStoryRepository.getSlidesByWebStoryId.mockResolvedValue(ok(mockSlides));
      mockWebStoryRepository.deleteSlidesById.mockResolvedValue(ok(mockSlide));
      mockWebStoryRepository.deleteWebStory.mockResolvedValue(ok(mockWebStory));

      // Act
      const result = await deleteWebStory(id);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(mockWebStory);
      }
      expect(mockWebStoryRepository.getSlidesByWebStoryId).toHaveBeenCalledWith(id);
      expect(mockWebStoryRepository.deleteSlidesById).toHaveBeenCalledTimes(2);
      expect(mockWebStoryRepository.deleteWebStory).toHaveBeenCalledWith(id);
    });

    it("should handle error when getting slides fails", async () => {
      // Arrange
      const id = 1;

      mockWebStoryRepository.getSlidesByWebStoryId.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await deleteWebStory(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });

    it("should handle error when deleting slides fails", async () => {
      // Arrange
      const id = 1;

      mockWebStoryRepository.getSlidesByWebStoryId.mockResolvedValue(ok(mockSlides));
      mockWebStoryRepository.deleteSlidesById.mockResolvedValueOnce(ok(mockSlide)).mockResolvedValueOnce(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await deleteWebStory(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getTagsForWebStory", () => {
    it("should successfully return tags for web story", async () => {
      // Arrange
      const webStoryId = 1;

      mockWebStoryRepository.getWebStoryTags.mockResolvedValue(ok(mockTags));

      // Act
      const result = await getTagsForWebStory(webStoryId);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(["nature", "adventure"]);
      }
      expect(mockWebStoryRepository.getWebStoryTags).toHaveBeenCalledWith(webStoryId);
    });

    it("should handle database error when getting tags", async () => {
      // Arrange
      const webStoryId = 1;

      mockWebStoryRepository.getWebStoryTags.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getTagsForWebStory(webStoryId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getSlidesByWebStoryId", () => {
    it("should successfully return slides for web story", async () => {
      // Arrange
      const webStoryId = 1;

      mockWebStoryRepository.getSlidesByWebStoryId.mockResolvedValue(ok(mockSlides));

      // Act
      const result = await getSlidesByWebStoryId(webStoryId);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(mockSlides);
        expect(result.value).toHaveLength(2);
      }
      expect(mockWebStoryRepository.getSlidesByWebStoryId).toHaveBeenCalledWith(webStoryId);
    });

    it("should handle database error when getting slides", async () => {
      // Arrange
      const webStoryId = 1;

      mockWebStoryRepository.getSlidesByWebStoryId.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getSlidesByWebStoryId(webStoryId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getPublicWebStory", () => {
    it("should successfully return complete web story view", async () => {
      // Arrange
      const id = 1;

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(ok(mockWebStory));
      mockWebStoryRepository.getSlidesByWebStoryId.mockResolvedValue(ok(mockSlides));
      mockWebStoryRepository.getWebStoryTags.mockResolvedValue(ok(mockTags));

      // Act
      const result = await getPublicWebStory(id);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(mockWebStory.id);
        expect(result.value.title).toBe(mockWebStory.title);
        expect(result.value.slides).toEqual(mockSlides);
        expect(result.value.tags).toEqual(["nature", "adventure"]);
      }
    });

    it("should handle error when web story not found", async () => {
      // Arrange
      const id = 999;

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(err(ERRORS.WEB_STORY_NOT_FOUND));

      // Act
      const result = await getPublicWebStory(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.WEB_STORY_NOT_FOUND);
      }
    });

    it("should handle error when getting slides fails", async () => {
      // Arrange
      const id = 1;

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(ok(mockWebStory));
      mockWebStoryRepository.getSlidesByWebStoryId.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getPublicWebStory(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });

    it("should handle error when getting tags fails", async () => {
      // Arrange
      const id = 1;

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(ok(mockWebStory));
      mockWebStoryRepository.getSlidesByWebStoryId.mockResolvedValue(ok(mockSlides));
      mockWebStoryRepository.getWebStoryTags.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getPublicWebStory(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getApprovedGarhwalStories", () => {
    it("should successfully return approved Garhwal stories", async () => {
      // Arrange
      const cursor = 100;
      const limit = 10;
      const garhwalStories = [mockApprovedWebStory];
      const expectedRegions = [Region.PauriGarhwal, Region.TehriGarhwal, Region.Dehradun, Region.Haridwar, Region.Chamoli, Region.Rudraprayag];

      mockWebStoryRepository.getWebStoriesForRegions.mockResolvedValue(ok(garhwalStories));

      // Act
      const result = await getApprovedGarhwalStories(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(garhwalStories);
      }
      expect(mockWebStoryRepository.getWebStoriesForRegions).toHaveBeenCalledWith(expectedRegions, cursor, limit);
    });

    it("should handle database error when getting Garhwal stories", async () => {
      // Arrange
      const cursor = 100;
      const limit = 10;

      mockWebStoryRepository.getWebStoriesForRegions.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getApprovedGarhwalStories(cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getApprovedKumaonStories", () => {
    it("should successfully return approved Kumaon stories", async () => {
      // Arrange
      const cursor = 100;
      const limit = 10;
      const kumaonStories = [mockApprovedWebStory];
      const expectedRegions = [Region.Almora, Region.Bageshwar, Region.Champawat, Region.Nainital, Region.Pithoragarh, Region.UdhamSinghNagar];

      mockWebStoryRepository.getWebStoriesForRegions.mockResolvedValue(ok(kumaonStories));

      // Act
      const result = await getApprovedKumaonStories(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(kumaonStories);
      }
      expect(mockWebStoryRepository.getWebStoriesForRegions).toHaveBeenCalledWith(expectedRegions, cursor, limit);
    });

    it("should handle database error when getting Kumaon stories", async () => {
      // Arrange
      const cursor = 100;
      const limit = 10;

      mockWebStoryRepository.getWebStoriesForRegions.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getApprovedKumaonStories(cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("updateWebStory", () => {
    it("should successfully update web story when author owns it", async () => {
      // Arrange
      const id = 1;
      const authorId = 1;
      const isAdmin = false;
      const title = "Updated Title";
      const coverImageUrl = "https://example.com/updated-cover.jpg";
      const status = Status.Pending;
      const tags = ["updated", "tags"];
      const region = Region.Haridwar;
      const category = Category.Environment;

      const updatedStory = { ...mockWebStory, title, cover_image_url: coverImageUrl };

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(ok(mockWebStory));
      mockWebStoryRepository.updateWebStory.mockResolvedValue(ok(updatedStory));

      // Act
      const result = await updateWebStory(id, authorId, isAdmin, title, coverImageUrl, status, tags, region, category);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.title).toBe(title);
        expect(result.value.cover_image_url).toBe(coverImageUrl);
      }
      expect(mockWebStoryRepository.updateWebStory).toHaveBeenCalledWith(id, title, coverImageUrl, status, tags, region, category);
    });

    it("should successfully update web story when user is admin", async () => {
      // Arrange
      const id = 1;
      const authorId = 2; // Different author
      const isAdmin = true;
      const title = "Admin Updated Title";

      const updatedStory = { ...mockWebStory, title };

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(ok(mockWebStory));
      mockWebStoryRepository.updateWebStory.mockResolvedValue(ok(updatedStory));

      // Act
      const result = await updateWebStory(id, authorId, isAdmin, title);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.title).toBe(title);
      }
    });

    it("should return error when non-owner non-admin tries to update", async () => {
      // Arrange
      const id = 1;
      const authorId = 2; // Different author
      const isAdmin = false;
      const title = "Unauthorized Update";

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(ok(mockWebStory));

      // Act
      const result = await updateWebStory(id, authorId, isAdmin, title);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.FORBIDDEN);
      }
    });

    it("should return error when web story not found", async () => {
      // Arrange
      const id = 999;
      const authorId = 1;
      const isAdmin = false;
      const title = "Updated Title";

      mockWebStoryRepository.getWebStoryById.mockResolvedValue(err(ERRORS.WEB_STORY_NOT_FOUND));

      // Act
      const result = await updateWebStory(id, authorId, isAdmin, title);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.WEB_STORY_NOT_FOUND);
      }
    });
  });

  describe("deleteWebStorySlides", () => {
    it("should successfully delete specified slides", async () => {
      // Arrange
      const id = 1;
      const slideIds = [1, 2];

      mockWebStoryRepository.deleteSlidesByIds.mockResolvedValue(ok(mockSlides));

      // Act
      const result = await deleteWebStorySlides(id, slideIds);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(mockSlides);
      }
      expect(mockWebStoryRepository.deleteSlidesByIds).toHaveBeenCalledWith(slideIds);
    });

    it("should handle database error when deleting slides", async () => {
      // Arrange
      const id = 1;
      const slideIds = [1, 2];

      mockWebStoryRepository.deleteSlidesByIds.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await deleteWebStorySlides(id, slideIds);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("addWebStorySlides", () => {
    it("should successfully add slides to web story", async () => {
      // Arrange
      const id = 1;
      const slides = [
        { image_url: "https://example.com/new1.jpg", caption: "New slide 1", slide_order: 3, duration: 6 },
        { image_url: "https://example.com/new2.jpg", caption: "New slide 2", slide_order: 4, duration: 8 },
      ];

      const newSlides = [
        { ...mockSlide, id: 3, slide_order: 3, caption: "New slide 1", duration: 6 },
        { ...mockSlide, id: 4, slide_order: 4, caption: "New slide 2", duration: 8 },
      ];

      mockWebStoryRepository.createSlide.mockResolvedValueOnce(ok(newSlides[0])).mockResolvedValueOnce(ok(newSlides[1]));

      // Act
      const result = await addWebStorySlides(id, slides);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(2);
        expect(result.value[0].slide_order).toBe(3);
        expect(result.value[1].slide_order).toBe(4);
      }
      expect(mockWebStoryRepository.createSlide).toHaveBeenCalledTimes(2);
    });

    it("should handle error when creating slide fails", async () => {
      // Arrange
      const id = 1;
      const slides = [
        { image_url: "https://example.com/new1.jpg", caption: "New slide 1", slide_order: 3, duration: 6 },
      ];

      mockWebStoryRepository.createSlide.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await addWebStorySlides(id, slides);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("updateWebStorySlide", () => {
    it("should successfully update slide", async () => {
      // Arrange
      const id = 1;
      const authorId = 1;
      const isAdmin = false;
      const imageUrl = "https://example.com/updated-slide.jpg";
      const caption = "Updated caption";
      const slideOrder = 2;
      const duration = 7;

      const updatedSlide = { ...mockSlide, image_url: imageUrl, caption, slide_order: slideOrder, duration };

      mockWebStoryRepository.getSlideByID.mockResolvedValue(ok(mockSlide));
      mockWebStoryRepository.updateSlide.mockResolvedValue(ok(updatedSlide));

      // Act
      const result = await updateWebStorySlide(id, authorId, isAdmin, imageUrl, caption, slideOrder, duration);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.image_url).toBe(imageUrl);
        expect(result.value.caption).toBe(caption);
        expect(result.value.slide_order).toBe(slideOrder);
        expect(result.value.duration).toBe(duration);
      }
      expect(mockWebStoryRepository.updateSlide).toHaveBeenCalledWith(id, imageUrl, caption, slideOrder, duration);
    });

    it("should return error when slide not found", async () => {
      // Arrange
      const id = 999;
      const authorId = 1;
      const isAdmin = false;
      const caption = "Updated caption";

      mockWebStoryRepository.getSlideByID.mockResolvedValue(err(ERRORS.WEB_STORY_NOT_FOUND));

      // Act
      const result = await updateWebStorySlide(id, authorId, isAdmin, undefined, caption);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.WEB_STORY_NOT_FOUND);
      }
    });

    it("should handle database error when updating slide", async () => {
      // Arrange
      const id = 1;
      const authorId = 1;
      const isAdmin = false;
      const caption = "Updated caption";

      mockWebStoryRepository.getSlideByID.mockResolvedValue(ok(mockSlide));
      mockWebStoryRepository.updateSlide.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await updateWebStorySlide(id, authorId, isAdmin, undefined, caption);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });
});
