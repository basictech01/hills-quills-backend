import { ERRORS, RequestError } from "../utils/error.ts";
import { Tag } from "../models/tag.model.ts";
import { err, ok } from "neverthrow";
import { getTrendingTags } from "./tag.controller.ts";

// Mock the repository module
jest.mock("../repositories/article.repository.ts", () => ({
  ArticleRepository: {
    getTrendingTags: jest.fn(),
  },
}));

import { ArticleRepository } from "../repositories/article.repository.ts";

// Get the mocked instances
const mockArticleRepository = ArticleRepository as jest.Mocked<typeof ArticleRepository>;

// Test data
const mockTags: Tag[] = [
  {
    id: 1,
    name: "technology",
  } as Tag,
  {
    id: 2,
    name: "environment",
  } as Tag,
  {
    id: 3,
    name: "politics",
  } as Tag,
  {
    id: 4,
    name: "culture",
  } as Tag,
  {
    id: 5,
    name: "sports",
  } as Tag,
];

const mockEmptyTags: Tag[] = [];

describe("Tag Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getTrendingTags", () => {
    it("should successfully return trending tag names", async () => {
      // Arrange
      mockArticleRepository.getTrendingTags.mockResolvedValue(ok(mockTags));

      // Act
      const result = await getTrendingTags();

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(["technology", "environment", "politics", "culture", "sports"]);
        expect(result.value).toHaveLength(5);
        expect(result.value).toEqual(expect.arrayContaining([
          expect.any(String)
        ]));
      }
      expect(mockArticleRepository.getTrendingTags).toHaveBeenCalledTimes(1);
      expect(mockArticleRepository.getTrendingTags).toHaveBeenCalledWith();
    });

    it("should return empty array when no trending tags exist", async () => {
      // Arrange
      mockArticleRepository.getTrendingTags.mockResolvedValue(ok(mockEmptyTags));

      // Act
      const result = await getTrendingTags();

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual([]);
        expect(result.value).toHaveLength(0);
      }
      expect(mockArticleRepository.getTrendingTags).toHaveBeenCalledTimes(1);
    });

    it("should handle single trending tag", async () => {
      // Arrange
      const singleTag: Tag[] = [mockTags[0]];
      mockArticleRepository.getTrendingTags.mockResolvedValue(ok(singleTag));

      // Act
      const result = await getTrendingTags();

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(["technology"]);
        expect(result.value).toHaveLength(1);
      }
    });

    it("should return error when repository fails with database error", async () => {
      // Arrange
      mockArticleRepository.getTrendingTags.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getTrendingTags();

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
        expect(result.error.code).toBe(10001);
        expect(result.error.statusCode).toBe(500);
      }
      expect(mockArticleRepository.getTrendingTags).toHaveBeenCalledTimes(1);
    });

    it("should handle any repository error correctly", async () => {
      // Arrange
      mockArticleRepository.getTrendingTags.mockResolvedValue(err(ERRORS.ARTICLE_SEARCH_FAILED));

      // Act
      const result = await getTrendingTags();

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.ARTICLE_SEARCH_FAILED);
      }
    });

    it("should preserve order of tags returned by repository", async () => {
      // Arrange
      const orderedTags: Tag[] = [
        { id: 3, name: "politics" } as Tag,
        { id: 1, name: "technology" } as Tag,
        { id: 5, name: "sports" } as Tag,
      ];
      mockArticleRepository.getTrendingTags.mockResolvedValue(ok(orderedTags));

      // Act
      const result = await getTrendingTags();

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(["politics", "technology", "sports"]);
        // Verify exact order is preserved
        expect(result.value[0]).toBe("politics");
        expect(result.value[1]).toBe("technology");
        expect(result.value[2]).toBe("sports");
      }
    });

    it("should handle tags with special characters in names", async () => {
      // Arrange
      const specialTags: Tag[] = [
        { id: 1, name: "artificial-intelligence" } as Tag,
        { id: 2, name: "machine_learning" } as Tag,
        { id: 3, name: "web development" } as Tag,
        { id: 4, name: "covid-19" } as Tag,
      ];
      mockArticleRepository.getTrendingTags.mockResolvedValue(ok(specialTags));

      // Act
      const result = await getTrendingTags();

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual([
          "artificial-intelligence",
          "machine_learning", 
          "web development",
          "covid-19"
        ]);
        expect(result.value).toHaveLength(4);
      }
    });

    it("should handle maximum number of trending tags (boundary test)", async () => {
      // Arrange
      const maxTags: Tag[] = Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        name: `tag${i + 1}`,
      } as Tag));
      mockArticleRepository.getTrendingTags.mockResolvedValue(ok(maxTags));

      // Act
      const result = await getTrendingTags();

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toHaveLength(10);
        expect(result.value[0]).toBe("tag1");
        expect(result.value[9]).toBe("tag10");
      }
    });

    it("should not modify original tag objects when mapping", async () => {
      // Arrange
      const originalTags: Tag[] = [
        { id: 1, name: "original" } as Tag,
      ];
      mockArticleRepository.getTrendingTags.mockResolvedValue(ok(originalTags));

      // Act
      const result = await getTrendingTags();

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual(["original"]);
      }
      // Verify original objects are unchanged
      expect(originalTags[0].id).toBe(1);
      expect(originalTags[0].name).toBe("original");
    });
  });
});
