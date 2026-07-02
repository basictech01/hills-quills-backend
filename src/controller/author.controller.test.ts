import { ERRORS, RequestError } from "../utils/error.ts";
import { Author, AuthorView } from "../models/author.model.ts";
import { err, ok } from "neverthrow";
import {
  updateAuthorProfile,
  signupAuthor,
  loginAuthor,
  getProfile,
  getPaginatedAllAuthors,
  getAuthorById,
  updateAuthorStatus,
  deleteAuthor,
  refreshToken
} from "./author.controller.ts";
import { IAuthorRepository } from "../repositories/author.repository.ts";

// Mock the repository module
jest.mock("../repositories/author.repository.ts", () => ({
  AuthorRepository: {
    findAuthorByEmail: jest.fn(),
    createAuthor: jest.fn(),
    getAuthorById: jest.fn(),
    updateAuthor: jest.fn(),
    getAllAuthors: jest.fn(),
    searchAuthors: jest.fn(),
    getAuthorsCount: jest.fn(),
    getAuthorsSearchCount: jest.fn(),
    updateAuthorStatus: jest.fn(),
    deleteAuthor: jest.fn(),
    getAuthorArticlesCount: jest.fn(),
  },
}));

// Mock bcrypt
jest.mock("bcryptjs", () => ({
  hash: jest.fn().mockResolvedValue("$2a$12$hashedpassword"),
  compare: jest.fn().mockResolvedValue(true),
}));

// Mock JWT utilities
jest.mock("../utils/jwt.ts", () => ({
  createAuthToken: jest.fn(),
  createRefreshToken: jest.fn(),
  decodeRefreshToken: jest.fn(),
}));

import { AuthorRepository } from "../repositories/author.repository.ts";
import bcrypt from "bcryptjs";
import { createAuthToken, createRefreshToken, decodeRefreshToken } from "../utils/jwt.ts";

// Get the mocked instances
const mockAuthorRepository = AuthorRepository as jest.Mocked<IAuthorRepository>;
const mockBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;
const mockCreateAuthToken = createAuthToken as jest.MockedFunction<typeof createAuthToken>;
const mockCreateRefreshToken = createRefreshToken as jest.MockedFunction<typeof createRefreshToken>;
const mockDecodeRefreshToken = decodeRefreshToken as jest.MockedFunction<typeof decodeRefreshToken>;

// Test data
const mockAuthor: Author = {
  id: 1,
  name: "John Doe",
  email: "john.doe@example.com",
  about: "Experienced writer and journalist",
  profession: "Journalist",
  profile_photo_url: "https://example.com/john.jpg",
  password_hash: "$2a$12$hashedpassword",
  is_active: true,
  created_at: new Date("2025-01-01T00:00:00.000Z"),
} as Author;

const mockAuthorView: AuthorView = {
  id: 1,
  name: "John Doe",
  email: "john.doe@example.com",
  about: "Experienced writer and journalist",
  profession: "Journalist",
  profile_photo_url: "https://example.com/john.jpg",
  is_active: true,
};

const mockAuthors: Author[] = [
  mockAuthor,
  {
    ...mockAuthor,
    id: 2,
    name: "Jane Smith",
    email: "jane.smith@example.com",
    about: "Tech blogger and content creator",
    profession: "Blogger",
  } as Author,
  {
    ...mockAuthor,
    id: 3,
    name: "Bob Wilson",
    email: "bob.wilson@example.com",
    about: "Sports writer and analyst",
    profession: "Sports Writer",
  } as Author,
];

const mockTokenData = {
  id: 1,
  is_admin: false,
  email: "john.doe@example.com",
  name: "John Doe",
};

describe("Author Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("updateAuthorProfile", () => {
    it("should successfully update author profile with all fields", async () => {
      // Arrange
      const authorId = 1;
      const name = "Updated John Doe";
      const email = "updated.john@example.com";
      const about = "Updated bio";
      const profession = "Senior Journalist";
      const profile_photo_url = "https://example.com/updated-john.jpg";
      
      const updatedAuthor = { ...mockAuthor, name, email, about, profession, profile_photo_url };

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(ok([]));
      mockAuthorRepository.updateAuthor.mockResolvedValue(ok(updatedAuthor));

      // Act
      const result = await updateAuthorProfile(authorId, name, email, about, profession, profile_photo_url);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.name).toBe(name);
        expect(result.value.email).toBe(email);
        expect(result.value.about).toBe(about);
        expect(result.value.profession).toBe(profession);
        expect(result.value.profile_photo_url).toBe(profile_photo_url);
      }
    });

    it("should successfully update author profile with partial fields", async () => {
      // Arrange
      const authorId = 1;
      const name = "Updated John Doe";
      
      const updatedAuthor = { ...mockAuthor, name };

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.updateAuthor.mockResolvedValue(ok(updatedAuthor));

      // Act
      const result = await updateAuthorProfile(authorId, name);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.name).toBe(name);
        expect(result.value.email).toBe(mockAuthorView.email); // Should remain unchanged
      }
    });

    it("should return error when author not found", async () => {
      // Arrange
      const authorId = 999;
      mockAuthorRepository.getAuthorById.mockResolvedValue(err(ERRORS.AUTHOR_NOT_FOUND));

      // Act
      const result = await updateAuthorProfile(authorId, "New Name");

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AUTHOR_NOT_FOUND);
      }
    });

    it("should return error when email already exists", async () => {
      // Arrange
      const authorId = 1;
      const email = "existing@example.com";
      const existingAuthor = { ...mockAuthor, id: 2, email };

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(ok([existingAuthor]));

      // Act
      const result = await updateAuthorProfile(authorId, undefined, email);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AUTHOR_EMAIL_EXISTS);
      }
    });

    it("should handle database error when checking email", async () => {
      // Arrange
      const authorId = 1;
      const email = "test@example.com";

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await updateAuthorProfile(authorId, undefined, email);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("signupAuthor", () => {
    it("should successfully create a new author and return login response", async () => {
      // Arrange
      const name = "New Author";
      const email = "new.author@example.com";
      const password = "password123";
      const about = "New author bio";
      const profession = "Writer";
      const profile_photo_url = "https://example.com/new-author.jpg";
      const hashedPassword = "$2a$12$hashedpassword";
      const token = "jwt.token.here";
      const refreshToken = "refresh.token.here";

      const newAuthor = { ...mockAuthor, id: 4, name, email, about, profession, profile_photo_url };

      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(ok([]));
      (mockBcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword);
      mockAuthorRepository.createAuthor.mockResolvedValue(ok(newAuthor));
      mockCreateAuthToken.mockReturnValue(token);
      mockCreateRefreshToken.mockReturnValue(refreshToken);

      // Act
      const result = await signupAuthor(name, email, password, about, profession, profile_photo_url);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.name).toBe(name);
        expect(result.value.email).toBe(email);
        expect(result.value.about).toBe(about);
        expect(result.value.profession).toBe(profession);
        expect(result.value.profile_photo_url).toBe(profile_photo_url);
        expect(result.value.token).toBe(token);
        expect(result.value.refresh_token).toBe(refreshToken);
      }
    });

    it("should return error when email already exists", async () => {
      // Arrange
      const name = "New Author";
      const email = "existing@example.com";
      const password = "password123";

      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(ok([mockAuthor]));

      // Act
      const result = await signupAuthor(name, email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AUTHOR_EMAIL_EXISTS);
      }
    });

    it("should handle database error when checking existing email", async () => {
      // Arrange
      const name = "New Author";
      const email = "new.author@example.com";
      const password = "password123";

      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await signupAuthor(name, email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });

    it("should handle database error when creating author", async () => {
      // Arrange
      const name = "New Author";
      const email = "new.author@example.com";
      const password = "password123";
      const hashedPassword = "$2a$12$hashedpassword";

      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(ok([]));
      (mockBcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword);
      mockAuthorRepository.createAuthor.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await signupAuthor(name, email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("loginAuthor", () => {
    it("should successfully login author with valid credentials", async () => {
      // Arrange
      const email = "john.doe@example.com";
      const password = "password123";
      const token = "jwt.token.here";
      const refreshToken = "refresh.token.here";

      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(ok([mockAuthor]));
      (mockBcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockCreateAuthToken.mockReturnValue(token);
      mockCreateRefreshToken.mockReturnValue(refreshToken);

      // Act
      const result = await loginAuthor(email, password);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.token).toBe(token);
        expect(result.value.refresh_token).toBe(refreshToken);
      }
    });

    it("should return error when author not found", async () => {
      // Arrange
      const email = "nonexistent@example.com";
      const password = "password123";

      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(ok([]));

      // Act
      const result = await loginAuthor(email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_AUTHOR_CREDENTIALS);
      }
    });

    it("should return error when password is invalid", async () => {
      // Arrange
      const email = "john.doe@example.com";
      const password = "wrongpassword";

      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(ok([mockAuthor]));
      (mockBcrypt.compare as jest.Mock).mockResolvedValue(false);

      // Act
      const result = await loginAuthor(email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_AUTHOR_CREDENTIALS);
      }
    });

    it("should handle database error when finding author", async () => {
      // Arrange
      const email = "john.doe@example.com";
      const password = "password123";

      mockAuthorRepository.findAuthorByEmail.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await loginAuthor(email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("getProfile", () => {
    it("should successfully return author profile", async () => {
      // Arrange
      const authorId = 1;
      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));

      // Act
      const result = await getProfile(authorId);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(authorId);
        expect(result.value.name).toBe(mockAuthor.name);
        expect(result.value.email).toBe(mockAuthor.email);
        expect(result.value).not.toHaveProperty('password_hash');
      }
    });

    it("should return error when author not found", async () => {
      // Arrange
      const authorId = 999;
      mockAuthorRepository.getAuthorById.mockResolvedValue(err(ERRORS.AUTHOR_NOT_FOUND));

      // Act
      const result = await getProfile(authorId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AUTHOR_NOT_FOUND);
      }
    });
  });

  describe("getPaginatedAllAuthors", () => {
    it("should successfully return paginated authors", async () => {
      // Arrange
      const cursor = 100;
      const limit = 10;

      mockAuthorRepository.getAllAuthors.mockResolvedValue(ok(mockAuthors));

      // Act
      const result = await getPaginatedAllAuthors(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.data).toHaveLength(3);
        expect(result.value.pagination.hasNext).toBe(false); // Since we have 3 items < limit 10
        expect(result.value.pagination.nextCursor).toBe(mockAuthors[2].id); // Last author's ID
      }
      expect(mockAuthorRepository.getAllAuthors).toHaveBeenCalledWith(cursor, limit);
    });

    it("should return hasNext=true when result count equals limit", async () => {
      // Arrange
      const cursor = 100;
      const limit = 3; // Same as mockAuthors length
      
      mockAuthorRepository.getAllAuthors.mockResolvedValue(ok(mockAuthors));

      // Act
      const result = await getPaginatedAllAuthors(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.data).toHaveLength(3);
        expect(result.value.pagination.hasNext).toBe(true); // Since count equals limit
        expect(result.value.pagination.nextCursor).toBe(mockAuthors[2].id);
      }
    });

    it("should handle database error when getting authors", async () => {
      // Arrange
      const cursor = 100;
      const limit = 10;

      mockAuthorRepository.getAllAuthors.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await getPaginatedAllAuthors(cursor, limit);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });

    it("should handle single author result", async () => {
      // Arrange
      const cursor = 100;
      const limit = 10;
      const singleAuthor = [mockAuthor];

      mockAuthorRepository.getAllAuthors.mockResolvedValue(ok(singleAuthor));

      // Act
      const result = await getPaginatedAllAuthors(cursor, limit);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.data).toHaveLength(1);
        expect(result.value.pagination.hasNext).toBe(false);
        expect(result.value.pagination.nextCursor).toBe(mockAuthor.id);
        expect(result.value.data[0]).toEqual(expect.objectContaining({
          id: mockAuthor.id,
          name: mockAuthor.name,
          email: mockAuthor.email,
          is_active: mockAuthor.is_active,
        }));
        // Should not contain password_hash
        expect(result.value.data[0]).not.toHaveProperty('password_hash');
      }
    });
  });

  describe("getAuthorById", () => {
    it("should successfully return author by ID", async () => {
      // Arrange
      const authorId = 1;
      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));

      // Act
      const result = await getAuthorById(authorId);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(authorId);
        expect(result.value.name).toBe(mockAuthor.name);
        expect(result.value).not.toHaveProperty('password_hash');
      }
    });

    it("should return error when author not found", async () => {
      // Arrange
      const authorId = 999;
      mockAuthorRepository.getAuthorById.mockResolvedValue(err(ERRORS.AUTHOR_NOT_FOUND));

      // Act
      const result = await getAuthorById(authorId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AUTHOR_NOT_FOUND);
      }
    });
  });

  describe("updateAuthorStatus", () => {
    it("should successfully update author status to inactive", async () => {
      // Arrange
      const authorId = 1;
      const isActive = false;
      const updatedAuthor = { ...mockAuthor, is_active: isActive };

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.updateAuthorStatus.mockResolvedValue(ok(updatedAuthor));

      // Act
      const result = await updateAuthorStatus(authorId, isActive);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(authorId);
      }
    });

    it("should successfully update author status to active", async () => {
      // Arrange
      const authorId = 1;
      const isActive = true;
      const updatedAuthor = { ...mockAuthor, is_active: isActive };

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.updateAuthorStatus.mockResolvedValue(ok(updatedAuthor));

      // Act
      const result = await updateAuthorStatus(authorId, isActive);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(authorId);
      }
    });

    it("should return error when author not found", async () => {
      // Arrange
      const authorId = 999;
      const isActive = false;

      mockAuthorRepository.getAuthorById.mockResolvedValue(err(ERRORS.AUTHOR_NOT_FOUND));

      // Act
      const result = await updateAuthorStatus(authorId, isActive);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AUTHOR_NOT_FOUND);
      }
    });

    it("should handle database error when updating status", async () => {
      // Arrange
      const authorId = 1;
      const isActive = false;

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.updateAuthorStatus.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await updateAuthorStatus(authorId, isActive);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("deleteAuthor", () => {
    it("should successfully delete author when no articles exist", async () => {
      // Arrange
      const authorId = 1;

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.getAuthorArticlesCount.mockResolvedValue(ok(0));
      mockAuthorRepository.deleteAuthor.mockResolvedValue(ok(mockAuthor));

      // Act
      const result = await deleteAuthor(authorId);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.id).toBe(authorId);
      }
    });

    it("should return error when author has articles", async () => {
      // Arrange
      const authorId = 1;

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.getAuthorArticlesCount.mockResolvedValue(ok(5));

      // Act
      const result = await deleteAuthor(authorId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AUTHOR_CANNOT_BE_DELETED_ARTICLES_FOUND);
      }
    });

    it("should return error when author not found", async () => {
      // Arrange
      const authorId = 999;

      mockAuthorRepository.getAuthorById.mockResolvedValue(err(ERRORS.AUTHOR_NOT_FOUND));

      // Act
      const result = await deleteAuthor(authorId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.AUTHOR_NOT_FOUND);
      }
    });

    it("should handle database error when checking articles count", async () => {
      // Arrange
      const authorId = 1;

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.getAuthorArticlesCount.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await deleteAuthor(authorId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });

    it("should handle database error when deleting author", async () => {
      // Arrange
      const authorId = 1;

      mockAuthorRepository.getAuthorById.mockResolvedValue(ok(mockAuthor));
      mockAuthorRepository.getAuthorArticlesCount.mockResolvedValue(ok(0));
      mockAuthorRepository.deleteAuthor.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await deleteAuthor(authorId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("refreshToken", () => {
    it("should successfully refresh token with valid refresh token", async () => {
      // Arrange
      const refreshTokenValue = "valid.refresh.token";
      const newToken = "new.jwt.token";
      const decodedData = mockTokenData;

      mockDecodeRefreshToken.mockReturnValue(decodedData);
      mockCreateAuthToken.mockReturnValue(newToken);

      // Act
      const result = await refreshToken(refreshTokenValue);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toBe(newToken);
      }
    });

    it("should return error when refresh token is invalid", async () => {
      // Arrange
      const invalidRefreshTokenValue = "invalid.refresh.token";

      mockDecodeRefreshToken.mockImplementation(() => {
        throw new Error("Invalid token");
      });

      // Act
      const result = await refreshToken(invalidRefreshTokenValue);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_REFRESH_TOKEN);
      }
    });

    it("should return error when refresh token is expired", async () => {
      // Arrange
      const expiredRefreshTokenValue = "expired.refresh.token";

      mockDecodeRefreshToken.mockImplementation(() => {
        throw new Error("Token expired");
      });

      // Act
      const result = await refreshToken(expiredRefreshTokenValue);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_REFRESH_TOKEN);
      }
    });
  });
});
