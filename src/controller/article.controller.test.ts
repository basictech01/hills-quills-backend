import { ERRORS, RequestError } from "../utils/error.ts";
import { 
  ArticlePublishedView,
  Article
} from "../models/article.model.ts";
import { Category } from "../types/category.ts";
import { Region } from "../types/region.ts";
import { Status } from "../types/status.ts";
import { err, ok } from "neverthrow";
import {
  getApprovedArticles,
  searchApprovedArticles,
  getApprovedArticlesByCategory,
  getApprovedArticlesByRegion,
  getApprovedArticleById,
  getArticles,
  getPendingArticles,
  createArticleLegacy as createArticle,
  approveArticle,
  rejectArticle,
  deleteArticle,
  updateArticleLegacy as updateArticle,
  getApprovedArticlesByTag,
  getApprovedForEachRegion,
  getArticleByID,
  updateArticleStatus,
  getTagsForArticle,
  getApprovedTopArticles,
  getApprovedGarhwalArticles,
  getApprovedKumaonArticles
} from "./article.controller.ts";

// Mock the repository module
jest.mock("../repositories/article.repository.ts", () => ({
  ArticleRepository: {
    getApprovedArticles: jest.fn(),
    searchApprovedArticles: jest.fn(),
    getApprovedArticlesByCategory: jest.fn(),
    getApprovedArticlesByRegion: jest.fn(),
    getApprovedArticleByID: jest.fn(),
    getArticles: jest.fn(),
    getPendingArticles: jest.fn(),
    create: jest.fn(),
    approveArticle: jest.fn(),
    updateStatusWithReason: jest.fn(),
    delete: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    getApprovedArticlesByTag: jest.fn(),
    getApprovedArticlesFromEachRegion: jest.fn(),
    getArticleByID: jest.fn(),
    incrementViewCount: jest.fn(),
    getArticleTags: jest.fn(),
    addTagsToArticle: jest.fn(),
    getTopApprovedArticles: jest.fn(),
    getApprovedArticlesForRegions: jest.fn(),
  },
}));

// Mock the author repository
jest.mock("../repositories/author.repository.ts", () => ({
  AuthorRepository: {
    getAuthorById: jest.fn(),
  },
}));

import { ArticleRepository } from "../repositories/article.repository.ts";
import { AuthorRepository } from "../repositories/author.repository.ts";

// Get the mocked instances
const mockArticleRepository = ArticleRepository as jest.Mocked<typeof ArticleRepository>;
const mockAuthorRepository = AuthorRepository as jest.Mocked<typeof AuthorRepository>;

// Test data
const mockArticlePublishedView: ArticlePublishedView = {
  id: 1,
  title: "Test Article",
  content: "Test article content",
  author_id: 1,
  category: Category.Politics,
  region: Region.Dehradun,
  image: "https://example.com/image.jpg",
  publish_date: new Date("2025-01-01T00:00:00.000Z"),
  tags: [],
  updated_at: new Date("2025-01-01T00:00:00.000Z"),
} as ArticlePublishedView;

const mockArticle: Article = {
  id: 1,
  author_id: 1,
  title: "Test Article",
  content: "Test article content",
  category: Category.Politics,
  region: Region.Dehradun,
  image: "https://example.com/image.jpg",
  status: "pending",
  rejection_reason: null,
  publish_date: null,
  created_at: new Date("2025-01-01T00:00:00.000Z"),
  updated_at: new Date("2025-01-01T00:00:00.000Z"),
} as Article;

const mockArticleList: ArticlePublishedView[] = [
  mockArticlePublishedView,
  {
    ...mockArticlePublishedView,
    id: 2,
    title: "Second Article",
    category: Category.Tourism,
  } as ArticlePublishedView,
];

const mockFullArticleList: Article[] = [
  mockArticle,
  {
    ...mockArticle,
    id: 2,
    title: "Second Article",
    status: "approved",
  } as Article,
];

// Additional mock data for new tests
const mockAuthor = {
  id: 1,
  name: "Test Author",
  email: "test@example.com",
  profile_photo_url: "https://example.com/profile.jpg",
  about: "Test author bio",
  profession: "Journalist",
  password_hash: "hashed_password",
  is_active: true,
  created_at: new Date("2025-01-01T00:00:00.000Z"),
} as any; // Using 'as any' to satisfy RowDataPacket requirements

const mockTags = [
  { id: 1, name: "technology" } as any, // Using 'as any' to satisfy RowDataPacket requirements
  { id: 2, name: "politics" } as any,
];

const mockArticleWithAuthor = {
  ...mockArticle,
  author_name: mockAuthor.name,
  author_email: mockAuthor.email,
  author_profile_photo_url: mockAuthor.profile_photo_url,
  author_about: mockAuthor.about,
  author_profession: mockAuthor.profession,
  tags: mockTags.map(tag => tag.name),
};

describe("Article Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getApprovedArticles", () => {
    it("should successfully return approved articles", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticles.mockResolvedValue(ok(mockFullArticleList));

      // Act
      const result = await getApprovedArticles(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(2);
        expect(result.value[0].title).toBe("Test Article");
        expect(result.value[1].title).toBe("Second Article");
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticles.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getApprovedArticles(cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("searchApprovedArticles", () => {
    it("should successfully return search results", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      const search = "test";
      mockArticleRepository.searchApprovedArticles.mockResolvedValue(ok([mockArticle]));

      // Act
      const result = await searchApprovedArticles(cursor, limit, search);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].title).toBe("Test Article");
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      const search = "test";
      mockArticleRepository.searchApprovedArticles.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await searchApprovedArticles(cursor, limit, search);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getApprovedArticlesByCategory", () => {
    it("should successfully return articles by valid category", async () => {
      // Arrange
      const category = "politics";
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticlesByCategory.mockResolvedValue(ok([mockArticle]));

      // Act
      const result = await getApprovedArticlesByCategory(category, cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].category).toBe(Category.Politics);
      }
    });

    it("should return error for invalid category", async () => {
      // Arrange
      const category = "invalid_category";
      const cursor = 0;
      const limit = 10;

      // Act
      const result = await getApprovedArticlesByCategory(category, cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_CATEGORY);
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const category = "politics";
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticlesByCategory.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getApprovedArticlesByCategory(category, cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getApprovedArticlesByRegion", () => {
    it("should successfully return articles by valid region", async () => {
      // Arrange
      const region = "dehradun";
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticlesByRegion.mockResolvedValue(ok([mockArticle]));

      // Act
      const result = await getApprovedArticlesByRegion(region, cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].region).toBe(Region.Dehradun);
      }
    });

    it("should return error for invalid region", async () => {
      // Arrange
      const region = "invalid_region";
      const cursor = 0;
      const limit = 10;

      // Act
      const result = await getApprovedArticlesByRegion(region, cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_REGION);
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const region = "dehradun";
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticlesByRegion.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getApprovedArticlesByRegion(region, cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getApprovedArticleById", () => {
    it("should successfully return article by ID", async () => {
      // Arrange
      const id = 1;
      mockArticleRepository.getApprovedArticleByID.mockResolvedValue(ok(mockArticle));
      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockArticleRepository.getArticleTags.mockResolvedValue(ok(mockTags));
      // Act
      const result = await getApprovedArticleById(id);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(id);
        expect(result.value.title).toBe("Test Article");
      }
    });

    it("should return error when article not found", async () => {
      // Arrange
      const id = 999;
      mockArticleRepository.getApprovedArticleByID.mockResolvedValue(err(ERRORS.ARTICLE_NOT_FOUND));

      // Act
      const result = await getApprovedArticleById(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.ARTICLE_NOT_FOUND);
      }
    });
  });

  describe("getArticles", () => {
    it("should successfully return all articles", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getArticles.mockResolvedValue(ok(mockFullArticleList));

      // Act
      const result = await getArticles(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(2);
        expect(result.value[0].title).toBe("Test Article");
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getArticles.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getArticles(cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getPendingArticles", () => {
    it("should successfully return pending articles", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      const pendingArticles = [{ ...mockArticle, status: "pending" as const }];
      mockArticleRepository.getPendingArticles.mockResolvedValue(ok(pendingArticles));

      // Act
      const result = await getPendingArticles(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].status).toBe("pending");
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getPendingArticles.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getPendingArticles(cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("createArticle", () => {
    it("should successfully create article with valid data", async () => {
      // Arrange
      const authorId = 1;
      const title = "New Article";
      const description = "New article description";
      const content = "New article content";
      const category = "politics";
      const region = "dehradun";
      const image = "https://example.com/new-image.jpg";
      
      const newArticle = { ...mockArticle, title, description, content };
      mockArticleRepository.create.mockResolvedValue(ok(newArticle));

      // Act
      const result = await createArticle(authorId, title, description, content, category, region, image);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.title).toBe(title);
        expect(result.value.description).toBe(description);
        expect(result.value.content).toBe(content);
      }
    });

    it("should return error for invalid category", async () => {
      // Arrange
      const authorId = 1;
      const title = "New Article";
      const description = "New article description";
      const content = "New article content";
      const category = "invalid_category";
      const region = "dehradun";
      const image = "https://example.com/new-image.jpg";

      // Act
      const result = await createArticle(authorId, title, description, content, category, region, image);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_CATEGORY);
      }
    });

    it("should return error for invalid region", async () => {
      // Arrange
      const authorId = 1;
      const title = "New Article";
      const description = "New article description";
      const content = "New article content";
      const category = "politics";
      const region = "invalid_region";
      const image = "https://example.com/new-image.jpg";

      // Act
      const result = await createArticle(authorId, title, description, content, category, region, image);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_REGION);
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const authorId = 1;
      const title = "New Article";
      const description = "New article description";
      const content = "New article content";
      const category = "politics";
      const region = "dehradun";
      const image = "https://example.com/new-image.jpg";
      
      mockArticleRepository.create.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await createArticle(authorId, title, description, content, category, region, image);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("approveArticle", () => {
    it("should successfully approve article", async () => {
      // Arrange
      const id = 1;
      const approvedArticle = { ...mockArticle, status: "approved" as const };
      mockArticleRepository.approveArticle.mockResolvedValue(ok(approvedArticle));

      // Act
      const result = await approveArticle(id);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(id);
        expect(result.value.status).toBe("approved");
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const id = 1;
      mockArticleRepository.approveArticle.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await approveArticle(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("rejectArticle", () => {
    it("should successfully reject article with reason", async () => {
      // Arrange
      const id = 1;
      const rejectionReason = "Content does not meet guidelines";
      const rejectedArticle = { ...mockArticle, status: "rejected" as const, rejection_reason: rejectionReason };
      mockArticleRepository.updateStatusWithReason.mockResolvedValue(ok(rejectedArticle));

      // Act
      const result = await rejectArticle(id, rejectionReason);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(id);
        expect(result.value.status).toBe("rejected");
        expect(result.value.rejection_reason).toBe(rejectionReason);
      }
    });

    it("should successfully reject article without reason", async () => {
      // Arrange
      const id = 1;
      const rejectedArticle = { ...mockArticle, status: "rejected" as const };
      mockArticleRepository.updateStatusWithReason.mockResolvedValue(ok(rejectedArticle));

      // Act
      const result = await rejectArticle(id);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(id);
        expect(result.value.status).toBe("rejected");
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const id = 1;
      mockArticleRepository.updateStatusWithReason.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await rejectArticle(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("deleteArticle", () => {
    it("should successfully delete article", async () => {
      // Arrange
      const id = 1;
      mockArticleRepository.delete.mockResolvedValue(ok(mockArticle));

      // Act
      const result = await deleteArticle(id);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(id);
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const id = 1;
      mockArticleRepository.delete.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await deleteArticle(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("updateArticle", () => {
    it("should successfully update article with all fields", async () => {
      // Arrange
      const id = 1;
      const authorId = 1;
      const title = "Updated Article";
      const description = "Updated description";
      const content = "Updated content";
      const category = "culture";
      const region = "haridwar";
      const image = "https://example.com/updated-image.jpg";
      
      const updatedArticle = { ...mockArticle, title, description, content };

      mockArticleRepository.findById.mockResolvedValue(ok(mockArticle));
      mockArticleRepository.update.mockResolvedValue(ok(updatedArticle));

      // Act
      const result = await updateArticle(id, authorId, title, description, content, category, region, image);
        console.log(result);
      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.title).toBe(title);
        expect(result.value.description).toBe(description);
        expect(result.value.content).toBe(content);
      }
    });

    it("should successfully update article with partial fields", async () => {
      // Arrange
      const id = 1;
      const authorId = 1;
      const title = "Updated Article";
      
      const updatedArticle = { ...mockArticle, title };

      mockArticleRepository.findById.mockResolvedValue(ok(mockArticle));
      mockArticleRepository.update.mockResolvedValue(ok(updatedArticle));

      // Act
      const result = await updateArticle(id, authorId, title);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.title).toBe(title);
      }
    });

    it("should return error when article not found", async () => {
      // Arrange
      const id = 999;
      const authorId = 1;
      mockArticleRepository.findById.mockResolvedValue(err(ERRORS.ARTICLE_NOT_FOUND));

      // Act
      const result = await updateArticle(id, authorId, "Updated Title");

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.ARTICLE_NOT_FOUND);
      }
    });

    it("should return error when author is not the owner", async () => {
      // Arrange
      const id = 1;
      const wrongAuthorId = 2;
      const articleWithDifferentAuthor = { ...mockArticle, author_id: 1 };

      mockArticleRepository.findById.mockResolvedValue(ok(articleWithDifferentAuthor));

      // Act
      const result = await updateArticle(id, wrongAuthorId, "Updated Title");

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.FORBIDDEN);
      }
    });

    it("should return error for invalid category", async () => {
      // Arrange
      const id = 1;
      const authorId = 1;
      const category = "invalid_category";

      mockArticleRepository.findById.mockResolvedValue(ok(mockArticle));

      // Act
      const result = await updateArticle(id, authorId, undefined, undefined, undefined, category);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_CATEGORY);
      }
    });

    it("should return error for invalid region", async () => {
      // Arrange
      const id = 1;
      const authorId = 1;
      const region = "invalid_region";

      mockArticleRepository.findById.mockResolvedValue(ok(mockArticle));

      // Act
      const result = await updateArticle(id, authorId, undefined, undefined, undefined, undefined, region);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_REGION);
      }
    });

    it("should handle database error when updating", async () => {
      // Arrange
      const id = 1;
      const authorId = 1;
      const title = "Updated Article";

      mockArticleRepository.findById.mockResolvedValue(ok(mockArticle));
      mockArticleRepository.update.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await updateArticle(id, authorId, title);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getApprovedArticlesByTag", () => {
    it("should successfully return articles by tag", async () => {
      // Arrange
      const tag = "technology";
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticlesByTag.mockResolvedValue(ok([mockArticle]));

      // Act
      const result = await getApprovedArticlesByTag(tag, cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].title).toBe("Test Article");
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const tag = "technology";
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticlesByTag.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getApprovedArticlesByTag(tag, cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getApprovedForEachRegion", () => {
    it("should successfully return approved articles from each region", async () => {
      // Arrange
      mockArticleRepository.getApprovedArticlesFromEachRegion.mockResolvedValue(ok([mockArticle]));

      // Act
      const result = await getApprovedForEachRegion();

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].title).toBe("Test Article");
      }
    });

    it("should handle database error", async () => {
      // Arrange
      mockArticleRepository.getApprovedArticlesFromEachRegion.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getApprovedForEachRegion();

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getArticleByID", () => {
    it("should successfully return article by ID with author info", async () => {
      // Arrange
      const id = 1;
      mockArticleRepository.getArticleByID.mockResolvedValue(ok(mockArticle));
      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockArticleRepository.getArticleTags.mockResolvedValue(ok(mockTags));

      // Act
      const result = await getArticleByID(id);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(id);
        expect(result.value.author_name).toBe(mockAuthor.name);
        expect(result.value.tags).toEqual(["technology", "politics"]);
      }
    });

    it("should return error when article not found", async () => {
      // Arrange
      const id = 999;
      mockArticleRepository.getArticleByID.mockResolvedValue(err(ERRORS.ARTICLE_NOT_FOUND));

      // Act
      const result = await getArticleByID(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.ARTICLE_NOT_FOUND);
      }
    });

    it("should return error when author not found", async () => {
      // Arrange
      const id = 1;
      mockArticleRepository.getArticleByID.mockResolvedValue(ok(mockArticle));
      mockAuthorRepository.getAuthorById.mockResolvedValue(err(ERRORS.AUTHOR_NOT_FOUND));

      // Act
      const result = await getArticleByID(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AUTHOR_NOT_FOUND);
      }
    });
  });

  describe("updateArticleStatus", () => {
    it("should successfully approve article", async () => {
      // Arrange
      const id = 1;
      const status = Status.Approved;
      const approvedArticle = { ...mockArticle, status: "approved" as const };
      mockArticleRepository.findById.mockResolvedValue(ok(mockArticle));
      mockArticleRepository.updateStatusWithReason.mockResolvedValue(ok(approvedArticle));

      // Act
      const result = await updateArticleStatus(id, status);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.status).toBe("approved");
      }
    });

    it("should successfully reject article with reason", async () => {
      // Arrange
      const id = 1;
      const status = Status.Rejected;
      const rejectionReason = "Content violates guidelines";
      const rejectedArticle = { ...mockArticle, status: "rejected" as const, rejection_reason: rejectionReason };
      mockArticleRepository.findById.mockResolvedValue(ok(mockArticle));
      mockArticleRepository.updateStatusWithReason.mockResolvedValue(ok(rejectedArticle));

      // Act
      const result = await updateArticleStatus(id, status, rejectionReason);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.status).toBe("rejected");
        expect(result.value.rejection_reason).toBe(rejectionReason);
      }
    });

    it("should return error when rejecting without reason", async () => {
      // Arrange
      const id = 1;
      const status = Status.Rejected;
      mockArticleRepository.findById.mockResolvedValue(ok(mockArticle));

      // Act
      const result = await updateArticleStatus(id, status);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.REJECTION_REASON_REQUIRED);
      }
    });

    it("should return error when article not found", async () => {
      // Arrange
      const id = 999;
      const status = Status.Approved;
      mockArticleRepository.findById.mockResolvedValue(err(ERRORS.ARTICLE_NOT_FOUND));

      // Act
      const result = await updateArticleStatus(id, status);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.ARTICLE_NOT_FOUND);
      }
    });
  });

  describe("getTagsForArticle", () => {
    it("should successfully return tags for article", async () => {
      // Arrange
      const id = 1;
      mockArticleRepository.getArticleTags.mockResolvedValue(ok(mockTags));

      // Act
      const result = await getTagsForArticle(id);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(["technology", "politics"]);
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const id = 1;
      mockArticleRepository.getArticleTags.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getTagsForArticle(id);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getApprovedTopArticles", () => {
    it("should successfully return top approved articles", async () => {
      // Arrange
      const cursor = 0;
      const limit = 5;
      mockArticleRepository.getTopApprovedArticles.mockResolvedValue(ok([mockArticle]));

      // Act
      const result = await getApprovedTopArticles(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].title).toBe("Test Article");
      }
    });

    it("should handle database error", async () => {
      // Arrange
      const cursor = 0;
      const limit = 5;
      mockArticleRepository.getTopApprovedArticles.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getApprovedTopArticles(cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getApprovedGarhwalArticles", () => {
    it("should successfully return approved Garhwal articles", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticlesForRegions.mockResolvedValue(ok([mockArticle]));

      // Act
      const result = await getApprovedGarhwalArticles(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].title).toBe("Test Article");
      }
      expect(mockArticleRepository.getApprovedArticlesForRegions).toHaveBeenCalledWith(
        [Region.PauriGarhwal, Region.TehriGarhwal, Region.Dehradun, Region.Haridwar, Region.Chamoli, Region.Rudraprayag, Region.Uttarkashi],
        cursor,
        limit
      );
    });

    it("should handle database error", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticlesForRegions.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getApprovedGarhwalArticles(cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getApprovedKumaonArticles", () => {
    it("should successfully return approved Kumaon articles", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticlesForRegions.mockResolvedValue(ok([mockArticle]));

      // Act
      const result = await getApprovedKumaonArticles(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(1);
        expect(result.value[0].title).toBe("Test Article");
      }
      expect(mockArticleRepository.getApprovedArticlesForRegions).toHaveBeenCalledWith(
        [Region.Almora, Region.Bageshwar, Region.Champawat, Region.Nainital, Region.Pithoragarh, Region.UdhamSinghNagar],
        cursor,
        limit
      );
    });

    it("should handle database error", async () => {
      // Arrange
      const cursor = 0;
      const limit = 10;
      mockArticleRepository.getApprovedArticlesForRegions.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getApprovedKumaonArticles(cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });
});
