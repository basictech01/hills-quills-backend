import { ERRORS, RequestError } from "../utils/error.ts";
import { Admin, AdminView } from "@models/admin.model.ts";
import { err, ok, Result } from "neverthrow";
import {
  getProfile,
  updateAdminProfile,
  signupAdmin,
  loginAdmin,
  refreshToken
} from "./admin.controller.ts";

import { IAdminRepository } from "@repositories/admin.repository.ts";
import { TokenData } from "@utils/jwt.ts";


// Mock bcryptjs
jest.mock("bcryptjs", () => ({
  hash: jest.fn().mockResolvedValue("hashed"),
  compare: jest.fn().mockReturnValue(true),
}));

import bcrypt from "bcryptjs";

// Mock JWT utility functions
jest.mock("@utils/jwt.ts", () => ({
  createAuthToken: jest.fn(),
  createRefreshToken: jest.fn(),
  decodeRefreshToken: jest.fn(),
}));

// Mock the repository modules with factory functions
jest.mock("../repositories/admin.repository.ts", () => ({
  AdminRepository: {
    findAdminByEmail: jest.fn(),
    findAdminByUsername: jest.fn(),
    createAdmin: jest.fn(),
    getAdminById: jest.fn(),
    updateAdmin: jest.fn(),
  },
}));

// Import the mocked modules after mocking
import { AdminRepository } from "../repositories/admin.repository.ts";
import { createAuthToken, createRefreshToken, decodeRefreshToken } from "@utils/jwt.ts";

// Create typed mocks from the imported repositories
const mockAdminRepository = AdminRepository as unknown as jest.Mocked<IAdminRepository>;
const mockBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;
const mockCreateAuthToken = createAuthToken as jest.MockedFunction<typeof createAuthToken>;
const mockCreateRefreshToken = createRefreshToken as jest.MockedFunction<typeof createRefreshToken>;
const mockDecodeRefreshToken = decodeRefreshToken as jest.MockedFunction<typeof decodeRefreshToken>;

// Test data
const mockAdmin: Admin = {
  id: 1,
  email: "test@admin.com",
  username: "testadmin",
  password_hash: "$2b$10$abcdefghijklmnopqrstuv",
  role: "editor" as const,
  created_at: new Date("2025-01-01T00:00:00.000Z"),
} as Admin;

const mockAdminView: AdminView = {
  id: 1,
  email: "test@admin.com",
  role: "editor" as const,
};

const mockTokenData: TokenData = {
  id: 1,
  is_admin: true,
  email: "test@admin.com",
  username: "testadmin",
};

const mockToken = "mock.jwt.token";
const mockRefreshToken = "mock.refresh.token";

describe("Admin Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getProfile", () => {
    it("should successfully return admin profile", async () => {
      // Arrange
      const adminId = 1;
      mockAdminRepository.getAdminById.mockResolvedValue(ok(mockAdmin));

      // Act
      const result = await getProfile(adminId);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toEqual({
          id: mockAdmin.id,
          username: mockAdmin.username,
          email: mockAdmin.email,
          role: mockAdmin.role,
        });
      }
      expect(mockAdminRepository.getAdminById).toHaveBeenCalledWith(adminId);
    });

    it("should return error when admin not found", async () => {
      // Arrange
      const adminId = 999;
      mockAdminRepository.getAdminById.mockResolvedValue(err(ERRORS.ADMIN_NOT_FOUND));

      // Act
      const result = await getProfile(adminId);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.ADMIN_NOT_FOUND);
      }
    });
  });

  describe("updateAdminProfile", () => {

    it("should successfully update admin email", async () => {
      // Arrange
      const userID = 1;
      const email = "newemail@admin.com";
      const updatedAdmin = { ...mockAdmin, email };

      mockAdminRepository.findAdminByEmail.mockResolvedValue(ok([]));
      mockAdminRepository.updateAdmin.mockResolvedValue(ok(updatedAdmin));

      // Act
      const result = await updateAdminProfile(userID, email);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.email).toBe(email);
        expect(result.value.id).toBe(userID);
      }
    });

    it("should return error when email already exists", async () => {
      // Arrange
      const userID = 1;
      const email = "existing@admin.com";

      mockAdminRepository.findAdminByEmail.mockResolvedValue(ok([mockAdmin]));

      // Act
      const result = await updateAdminProfile(userID, email);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.ADMIN_EMAIL_EXISTS);
      }
    });


    it("should handle database error during update", async () => {
      // Arrange
      const userID = 1;
      const email = "test@admin.com";

      mockAdminRepository.findAdminByEmail.mockResolvedValue(ok([]));
      mockAdminRepository.updateAdmin.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await updateAdminProfile(userID, email);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("signupAdmin", () => {
    it("should successfully create new admin and return login response", async () => {
      // Arrange
      const email = "newadmin@test.com";
      const password = "password123";
      const hashedPassword = "$2b$12$hashedpassword";
      const newAdmin = { ...mockAdmin, email };

      mockAdminRepository.findAdminByEmail.mockResolvedValue(ok([]));
      (mockBcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword);
      mockAdminRepository.createAdmin.mockResolvedValue(ok(newAdmin));
      mockCreateAuthToken.mockReturnValue(mockToken);
      mockCreateRefreshToken.mockReturnValue(mockRefreshToken);

      // Act
      const result = await signupAdmin(email, password);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.email).toBe(email);
        expect(result.value.token).toBe(mockToken);
        expect(result.value.refresh_token).toBe(mockRefreshToken);
        expect(result.value.id).toBe(newAdmin.id);
        expect(result.value.role).toBe(newAdmin.role);
      }
    });

    it("should return error when email already exists", async () => {
      // Arrange
      const email = "existing@admin.com";
      const password = "password123";

      mockAdminRepository.findAdminByEmail.mockResolvedValue(ok([mockAdmin]));

      // Act
      const result = await signupAdmin(email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.ADMIN_EMAIL_EXISTS);
      }
    });

    it("should handle database error during admin creation", async () => {
      // Arrange
      const email = "newadmin@test.com";
      const password = "password123";
      const hashedPassword = "$2b$12$hashedpassword";

      mockAdminRepository.findAdminByEmail.mockResolvedValue(ok([]));
      (mockBcrypt.hash as jest.Mock).mockResolvedValue(hashedPassword);
      mockAdminRepository.createAdmin.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await signupAdmin(email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("loginAdmin", () => {
    it("should successfully login admin and return login response", async () => {
      // Arrange
      const email = "test@admin.com";
      const password = "password123";

      mockAdminRepository.findAdminByEmail.mockResolvedValue(ok([mockAdmin]));
      (mockBcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockCreateAuthToken.mockReturnValue(mockToken);
      mockCreateRefreshToken.mockReturnValue(mockRefreshToken);

      // Act
      const result = await loginAdmin(email, password);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value.email).toBe(email);
        expect(result.value.token).toBe(mockToken);
        expect(result.value.refresh_token).toBe(mockRefreshToken);
        expect(result.value.id).toBe(mockAdmin.id);
        expect(result.value.role).toBe(mockAdmin.role);
      }
    });

    it("should return error when admin not found", async () => {
      // Arrange
      const email = "notfound@admin.com";
      const password = "password123";

      mockAdminRepository.findAdminByEmail.mockResolvedValue(ok([]));

      // Act
      const result = await loginAdmin(email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.ADMIN_NOT_FOUND);
      }
      expect(mockBcrypt.compare).not.toHaveBeenCalled();
    });

    it("should return error when password is invalid", async () => {
      // Arrange
      const email = "test@admin.com";
      const password = "wrongpassword";

      mockAdminRepository.findAdminByEmail.mockResolvedValue(ok([mockAdmin]));
      (mockBcrypt.compare as jest.Mock).mockResolvedValue(false);

      // Act
      const result = await loginAdmin(email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_ADMIN_CREDENTIALS);
      }
    });

    it("should handle database error during login", async () => {
      // Arrange
      const email = "test@admin.com";
      const password = "password123";

      mockAdminRepository.findAdminByEmail.mockResolvedValue(err(ERRORS.DATABASE_ERROR));

      // Act
      const result = await loginAdmin(email, password);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.DATABASE_ERROR);
      }
    });
  });

  describe("refreshToken", () => {
    it("should successfully refresh token and return new auth token", async () => {
      // Arrange
      const refreshTokenString = "valid.refresh.token";
      const newAuthToken = "new.auth.token";

      mockDecodeRefreshToken.mockReturnValue(mockTokenData);
      mockCreateAuthToken.mockReturnValue(newAuthToken);

      // Act
      const result = await refreshToken(refreshTokenString);

      // Assert
      expect(result.isOk()).toBe(true);
      if (result.isOk()) {
        expect(result.value).toBe(newAuthToken);
      }
    });

    it("should return error when refresh token is invalid", async () => {
      // Arrange
      const invalidRefreshToken = "invalid.refresh.token";

      mockDecodeRefreshToken.mockImplementation(() => {
        throw new Error("Invalid token");
      });

      // Act
      const result = await refreshToken(invalidRefreshToken);

      // Assert
      expect(result.isErr()).toBe(true);
      if (result.isErr()) {
        expect(result.error).toBe(ERRORS.INVALID_REFRESH_TOKEN);
      }
    });
  });
});
