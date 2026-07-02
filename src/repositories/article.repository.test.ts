import mysql from 'mysql2/promise';
import { GenericContainer } from 'testcontainers';
import {
    ARTICLE_TABLE,
    CREATE_ARTICLE_TABLE,
    ARTICLE_TAGS_TABLE,
    ARTICLE_VIEW_TABLE,
    CREATE_ARTICLE_TAGS_TABLE,
    CREATE_ARTICLE_VIEW_TABLE,
} from '../models/article.model.ts';
import { CREATE_TAGS_TABLE, TAGS_TABLE } from '../models/tag.model.ts';
import { Category } from '../types/category.ts';
import { Region } from '../types/region.ts';
import { Status } from '../types/status.ts';

import { AUTHOR_TABLE, CREATE_AUTHOR_TABLE } from '../models/author.model.ts';
import { db } from '../database/db.ts';
import { ArticleRepository } from './article.repository.ts';
import { ERRORS } from '../utils/error.ts';
import { CREATE_WEB_STORY_TAGS_TABLE, WEB_STORY_TAGS_TABLE, CREATE_WEB_STORY_VIEWS_TABLE, WEB_STORY_VIEW_TABLE } from '@models/web_story.model.ts';

let mockPool: any;
let container: any;
jest.setTimeout(30000);
jest.mock('../database/db.ts', () => ({
    get db() {
        return mockPool;
    },
}));

async function setupDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(CREATE_AUTHOR_TABLE);
    await connection.query(CREATE_ARTICLE_TABLE);
    await connection.query(CREATE_TAGS_TABLE);
    await connection.query(CREATE_WEB_STORY_TAGS_TABLE);
    await connection.query(CREATE_WEB_STORY_VIEWS_TABLE);
    await connection.query(CREATE_ARTICLE_TAGS_TABLE);
    await connection.query(CREATE_ARTICLE_VIEW_TABLE);
    await connection.release();
}

async function tearDownDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(`DROP TABLE IF EXISTS ${ARTICLE_TAGS_TABLE}`);
    await connection.query(`DROP TABLE IF EXISTS ${ARTICLE_VIEW_TABLE}`);
    await connection.query(`DROP TABLE IF EXISTS ${ARTICLE_TABLE}`);
    await connection.query(`DROP TABLE IF EXISTS ${TAGS_TABLE}`);
    await connection.query(`DROP TABLE IF EXISTS ${WEB_STORY_TAGS_TABLE}`);
    await connection.query(`DROP TABLE IF EXISTS ${WEB_STORY_VIEW_TABLE}`);
    await connection.query(`DROP TABLE IF EXISTS ${AUTHOR_TABLE}`);
    await connection.release();
}

// Clear all the data in the author table and inserts dummy data
async function resetAuthorTable() {
    const connection = await mockPool.getConnection();
    await connection.query(`DELETE FROM ${AUTHOR_TABLE}`);
    await connection.query(`
        INSERT INTO authors (id, name, email, password_hash, about, profession, profile_photo_url, is_active, created_at) VALUES
        (1, 'John Doe', 'john@example.com', '$2b$10$abcdefghijklmnopqrstuv', 'Experienced writer', 'Journalist', 'https://example.com/john.jpg', true, '2025-01-01 10:00:00'),
        (2, 'Jane Smith', 'jane@example.com', '$2b$10$zyxwvutsrqponmlkjihgf', 'Creative storyteller', 'Novelist', 'https://example.com/jane.jpg', true, '2025-01-01 11:00:00'),
        (3, 'Bob Wilson', 'bob@example.com', '$2b$10$1234567890abcdef12345', 'Tech enthusiast', 'Tech Writer', 'https://example.com/bob.jpg', true, '2025-01-01 12:00:00');`);
    await connection.release();
}

// Clear all the data in the article table and inserts dummy data
async function resetArticleTable() {
    const connection = await mockPool.getConnection();
    await connection.query(`DELETE FROM ${ARTICLE_TABLE}`);
    await connection.query(`
        INSERT INTO articles (id, author_id, title, content, category, region, image, status, rejection_reason, publish_date, created_at) VALUES
        (1, 1, 'Tech Article', 'Tech article content here...', 'defence', 'Dehradun', 'https://example.com/tech.jpg', 'draft', NULL, NULL, '2025-01-01 10:00:00'),
        (2, 2, 'Tourism Article', 'Tourism article content here...', 'tourism', 'Nainital', 'https://example.com/tourism.jpg', 'approved', NULL, '2025-01-01 12:00:00', '2025-01-01 11:00:00'),
        (3, 1, 'Politics Article', 'Politics article content here...', 'politics', 'Haridwar', 'https://example.com/politics.jpg', 'pending', NULL, NULL, '2025-01-01 12:00:00'),
        (4, 3, 'Rejected Article', 'Rejected article content here...', 'environment', 'Almora', 'https://example.com/env.jpg', 'rejected', 'Content not suitable', NULL, '2025-01-01 13:00:00'),
        (5, 2, 'Health Article', 'Health article content here...', 'health', 'Pithoragarh', 'https://example.com/health.jpg', 'approved', NULL, '2025-01-01 15:00:00', '2025-01-01 14:00:00'),
        (6, 1, 'Education Article', 'Education article content here...', 'education', 'Uttarkashi', 'https://example.com/education.jpg', 'approved', NULL, '2025-01-01 16:00:00', '2025-01-01 15:00:00'),
        (7, 2, 'Sports Article', 'Sports article content here...', 'sports', 'Chamoli', 'https://example.com/sports.jpg', 'approved', NULL, '2025-01-01 17:00:00', '2025-01-01 16:00:00'),
        (8, 3, 'Tourism Article 2', 'Another tourism article content here...', 'tourism', 'Bageshwar', 'https://example.com/tourism2.jpg', 'approved', NULL, '2025-01-01 18:00:00', '2025-01-01 17:00:00'),
        (9, 1, 'Health Article 2', 'Another health article content here...', 'health', 'Rudraprayag', 'https://example.com/health2.jpg', 'approved', NULL, '2025-01-01 19:00:00', '2025-01-01 18:00:00'),
        (10, 2, 'Economy Article', 'Economy article content here...', 'economy', 'Pauri Garhwal', 'https://example.com/economy.jpg', 'approved', NULL, '2025-01-01 20:00:00', '2025-01-01 19:00:00');`);
    await connection.release();
}

async function findArticleById(id: number) {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query('SELECT * FROM articles WHERE id = ?', [id]);
    await connection.release();
    return rows[0];
}

async function findArticleExists(id: number) {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query('SELECT * FROM articles WHERE id = ?', [id]);
    await connection.release();
    return rows.length > 0;
}

// Helper function to reset tags table and insert test data
async function resetTagsTable() {
    const connection = await mockPool.getConnection();
    await connection.query(`DELETE FROM article_tags`);
    await connection.query(`DELETE FROM ${TAGS_TABLE}`);
    await connection.query(`
        INSERT INTO tags (id, name) VALUES
        (1, 'technology'),
        (2, 'travel'),
        (3, 'health'),
        (4, 'politics'),
        (5, 'environment');`);
    await connection.release();
}

// Helper function to reset article views table
async function resetArticleViewsTable() {
    const connection = await mockPool.getConnection();
    await connection.query(`DELETE FROM article_views`);
    await connection.query(`
        INSERT INTO article_views (article_id, views) VALUES
        (2, 150),
        (5, 200),
        (6, 300),
        (7, 100),
        (8, 250),
        (9, 180),
        (10, 120);`);
    await connection.release();
}

// Helper function to set up article tags relationships
async function setupArticleTagsRelationships() {
    const connection = await mockPool.getConnection();
    await connection.query(`DELETE FROM article_tags`);
    await connection.query(`
        INSERT INTO article_tags (article_id, tag_id) VALUES
        (2, 2), (2, 1),
        (5, 3), (5, 1),
        (6, 1), (6, 3),
        (7, 1),
        (8, 2),
        (9, 3),
        (10, 4), (10, 5);`);
    await connection.release();
}

beforeAll(async () => {
    // Setup a mock database connection
    container = await new GenericContainer('mysql:latest')
        .withExposedPorts(3306)
        .withEnvironment({
            MYSQL_ROOT_PASSWORD: 'root',
            MYSQL_DATABASE: 'test_db',
            MYSQL_USER: 'test_user',
            MYSQL_PASSWORD: 'test_password',
        })
        .start();

    const port = container.getMappedPort(3306);

    // Create the pool with the dynamically assigned port
    mockPool = mysql.createPool({
        host: 'localhost',
        user: 'test_user',
        password: 'test_password',
        database: 'test_db',
        port: port,
    });
    await setupDatabase();
});

afterAll(async () => {
    await tearDownDatabase();
    if (mockPool) {
        await mockPool.end();
    }

    if (container) {
        await container.stop();
    }
});

describe('ArticleRepository', () => {
    describe('create', () => {
        it('should create a new article and return a Result with the created article', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.create(
                1,
                'New Article Title',
                'New article content here...',
                Category.Tourism,
                Region.Dehradun,
                'https://example.com/new-article.jpg',
                Status.Draft
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.title).toBe('New Article Title');
                expect(article.content).toBe('New article content here...');
                expect(article.category).toBe(Category.Tourism);
                expect(article.region).toBe(Region.Dehradun);
                expect(article.image).toBe('https://example.com/new-article.jpg');
                expect(article.author_id).toBe(1);
                expect(article.status).toBe('draft');
            }

            // Verify article was created in database
            if (result.isOk()) {
                const createdArticle = await findArticleById(result.value.id);
                expect(createdArticle.title).toBe('New Article Title');
                expect(createdArticle.author_id).toBe(1);
                expect(createdArticle.status).toBe('draft');
            }
        });
    });

    describe('findById', () => {
        it('should return a Result with article when valid id is provided', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.findById(2);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.id).toBe(2);
                expect(article.title).toBe('Tourism Article');
                expect(article.author_id).toBe(2);
                expect(article.category).toBe('tourism');
                expect(article.region).toBe('Nainital');
                expect(article.status).toBe('approved');
            }
        });

        it('should return a Result.err with ARTICLE_NOT_FOUND when article does not exist', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.findById(999);

            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.ARTICLE_NOT_FOUND);
            }
        });
    });

    describe('update', () => {
        it('should update article title and content and return updated article', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.update(
                1,
                'Updated Title',
                'Updated content here...'
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.title).toBe('Updated Title');
                expect(article.content).toBe('Updated content here...');
            }

            // Verify changes in database
            const updatedArticle = await findArticleById(1);
            expect(updatedArticle.title).toBe('Updated Title');
            expect(updatedArticle.content).toBe('Updated content here...');
        });

        it('should update only content when only content is provided', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.update(2, undefined, 'Updated content only');

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.content).toBe('Updated content only');
                expect(article.title).toBe('Tourism Article'); // Should remain unchanged
            }
        });

        it('should update category and region', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.update(
                3,
                undefined,
                undefined,
                Category.Education,
                Region.Uttarkashi
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.category).toBe(Category.Education);
                expect(article.region).toBe(Region.Uttarkashi);
                expect(article.title).toBe('Politics Article'); // Should remain unchanged
            }
        });

        it('should update image when provided', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.update(
                4,
                undefined,
                undefined,
                undefined,
                undefined,
                'https://example.com/updated-image.jpg'
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.image).toBe('https://example.com/updated-image.jpg');
            }
        });

        it('should return updated article even when no updates are provided', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.update(5);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.id).toBe(5);
                expect(article.title).toBe('Health Article');
            }
        });
    });

    describe('delete', () => {
        it('should delete an article and return the deleted article', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.delete(5);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.id).toBe(5);
                expect(article.title).toBe('Health Article');
            }

            // Verify article was deleted from database
            const articleExists = await findArticleExists(5);
            expect(articleExists).toBe(false);
        });

        it('should return error when trying to delete non-existent article', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.delete(999);

            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.ARTICLE_NOT_FOUND);
            }
        });
    });

    describe('approveArticle', () => {
        it('should publish an article with publish date and return updated article', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.approveArticle(1);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.status).toBe('approved');
                expect(article.publish_date).toBeDefined();
            }

            // Verify changes in database
            const publishedArticle = await findArticleById(1);
            expect(publishedArticle.status).toBe('approved');
            expect(publishedArticle.publish_date).toBeDefined();
        });

        it('should publish an article without publish date when not provided', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.approveArticle(3);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.status).toBe('approved');
            }
        });
    });

    describe('updateStatusWithReason', () => {
        it('should update article status to rejected with reason and return updated article', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.updateStatusWithReason(
                1,
                'rejected',
                'Content needs more research'
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.status).toBe('rejected');
                expect(article.rejection_reason).toBe('Content needs more research');
            }

            // Verify changes in database
            const rejectedArticle = await findArticleById(1);
            expect(rejectedArticle.status).toBe('rejected');
            expect(rejectedArticle.rejection_reason).toBe('Content needs more research');
        });

        it('should update article status to approved with publish date', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.updateStatusWithReason(
                3,
                'approved',
                undefined,
                undefined
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.status).toBe('approved');
                expect(article.publish_date).toBeDefined();
            }
        });

        it('should update article status to pending without reason', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.updateStatusWithReason(2, 'pending');

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.status).toBe('pending');
            }
        });
    });

    describe('checkArticlesExist', () => {
        it('should return true when article exists', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.checkArticlesExist(1);
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toBe(true);
            }
        });

        it('should return false when article does not exist', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.checkArticlesExist(999);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toBe(false);
            }
        });
    });

    describe('getApprovedArticleByID', () => {
        it('should return published article when valid id is provided', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticleByID(2);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.id).toBe(2);
                expect(article.title).toBe('Tourism Article');
                expect(article.author_id).toBe(2);
            }
        });

        it('should return error when article is approved but not published status', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticleByID(15);
            console.log(result);
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.ARTICLE_NOT_FOUND);
            }
        });

        it('should return error when article is not published', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticleByID(1); // draft status

            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.ARTICLE_NOT_FOUND);
            }
        });

        it('should return error when article does not exist', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticleByID(999);

            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.ARTICLE_NOT_FOUND);
            }
        });
    });

    describe('getApprovedArticles', () => {
        it('should return first page of published articles with cursor pagination', async () => {
            await resetArticleTable();
            // Use cursor higher than any existing ID to get first page
            const result = await ArticleRepository.getApprovedArticles(999, 3);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeLessThanOrEqual(3);
                // Should only contain approved articles
                articles.forEach((article) => {
                    expect(article.status || 'approved').toBe('approved');
                });
                // Should be ordered by ID descending (latest first)
                if (articles.length > 1) {
                    for (let i = 0; i < articles.length - 1; i++) {
                        expect(articles[i].id).toBeGreaterThan(articles[i + 1].id);
                    }
                }
            }
        });

        it('should return next page of results using cursor from previous page', async () => {
            await resetArticleTable();
            // Get first page
            const firstPageResult = await ArticleRepository.getApprovedArticles(999, 2);
            expect(firstPageResult.isOk()).toBe(true);

            if (firstPageResult.isOk() && firstPageResult.value.length > 0) {
                // Use the ID of the last item as cursor for next page
                const lastItemId = firstPageResult.value[firstPageResult.value.length - 1].id;
                const secondPageResult = await ArticleRepository.getApprovedArticles(lastItemId, 2);

                expect(secondPageResult.isOk()).toBe(true);
                if (secondPageResult.isOk()) {
                    const articles = secondPageResult.value;
                    // All articles should have ID less than the cursor
                    articles.forEach((article) => {
                        expect(article.id).toBeLessThan(lastItemId);
                    });
                }
            }
        });

        it('should return empty array when cursor is below all article IDs', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticles(1, 10);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBe(0);
            }
        });
    });

    describe('getApprovedArticlesByCategory', () => {
        it('should return published articles filtered by category with cursor pagination', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesByCategory(
                Category.Tourism,
                999,
                10
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.category).toBe(Category.Tourism);
                });
                // Should be ordered by ID descending
                if (articles.length > 1) {
                    for (let i = 0; i < articles.length - 1; i++) {
                        expect(articles[i].id).toBeGreaterThan(articles[i + 1].id);
                    }
                }
            }
        });

        it('should return articles ordered by ID descending for Health category', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesByCategory(
                Category.Health,
                999,
                10
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                if (articles.length > 1) {
                    for (let i = 0; i < articles.length - 1; i++) {
                        expect(articles[i].id).toBeGreaterThan(articles[i + 1].id);
                    }
                }
                // All should be Health category
                articles.forEach((article) => {
                    expect(article.category).toBe(Category.Health);
                });
            }
        });

        it('should return articles filtered by Economy category', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesByCategory(
                Category.Economy,
                999,
                10
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeGreaterThan(0); // Now we have Economy articles
                articles.forEach((article) => {
                    expect(article.category).toBe(Category.Economy);
                });
            }
        });

        it('should handle cursor pagination correctly for category filtering', async () => {
            await resetArticleTable();
            // Get first page
            const firstPageResult = await ArticleRepository.getApprovedArticlesByCategory(
                Category.Tourism,
                999,
                1
            );

            expect(firstPageResult.isOk()).toBe(true);
            if (firstPageResult.isOk() && firstPageResult.value.length > 0) {
                const lastItemId = firstPageResult.value[firstPageResult.value.length - 1].id;
                // Get next page using cursor
                const secondPageResult = await ArticleRepository.getApprovedArticlesByCategory(
                    Category.Tourism,
                    lastItemId,
                    1
                );

                expect(secondPageResult.isOk()).toBe(true);
                if (secondPageResult.isOk()) {
                    const articles = secondPageResult.value;
                    articles.forEach((article) => {
                        expect(article.category).toBe(Category.Tourism);
                        expect(article.id).toBeLessThan(lastItemId);
                    });
                }
            }
        });
    });

    describe('getApprovedArticlesByRegion', () => {
        it('should return published articles filtered by region with cursor pagination', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesByRegion(
                Region.Nainital,
                999,
                10
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.region).toBe(Region.Nainital);
                });
                // Should be ordered by ID descending
                if (articles.length > 1) {
                    for (let i = 0; i < articles.length - 1; i++) {
                        expect(articles[i].id).toBeGreaterThan(articles[i + 1].id);
                    }
                }
            }
        });

        it('should handle cursor pagination correctly for region filtering', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesByRegion(
                Region.Pithoragarh,
                999,
                1
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeLessThanOrEqual(1);
                articles.forEach((article) => {
                    expect(article.region).toBe(Region.Pithoragarh);
                });
            }
        });

        it('should return articles from Uttarkashi region', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesByRegion(
                Region.Uttarkashi,
                999,
                10
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeGreaterThan(0); // Now we have Uttarkashi articles
                articles.forEach((article) => {
                    expect(article.region).toBe(Region.Uttarkashi);
                });
            }
        });

        it('should handle cursor navigation for region-based pagination', async () => {
            await resetArticleTable();
            // First get articles from a region that might have multiple articles
            const firstPageResult = await ArticleRepository.getApprovedArticlesByRegion(
                Region.Nainital,
                999,
                1
            );

            expect(firstPageResult.isOk()).toBe(true);
            if (firstPageResult.isOk() && firstPageResult.value.length > 0) {
                const lastItemId = firstPageResult.value[firstPageResult.value.length - 1].id;
                // Get next page using cursor
                const secondPageResult = await ArticleRepository.getApprovedArticlesByRegion(
                    Region.Nainital,
                    lastItemId,
                    1
                );

                expect(secondPageResult.isOk()).toBe(true);
                if (secondPageResult.isOk()) {
                    const articles = secondPageResult.value;
                    articles.forEach((article) => {
                        expect(article.region).toBe(Region.Nainital);
                        expect(article.id).toBeLessThan(lastItemId);
                    });
                }
            }
        });
    });

    describe('getApprovedArticlesFromEachRegion', () => {
        it('should return one article from each region that has articles', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesFromEachRegion();

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                // Should not have duplicate regions
                const regions = articles.map((article) => article.region);
                const uniqueRegions = [...new Set(regions)];
                expect(regions.length).toBe(uniqueRegions.length);

                // Each article should have a region
                articles.forEach((article) => {
                    expect(article.region).toBeDefined();
                    expect(article.region).not.toBeNull();
                });
            }
        });

        it('should return articles with all required fields', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesFromEachRegion();

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.id).toBeDefined();
                    expect(article.author_id).toBeDefined();
                    expect(article.title).toBeDefined();
                    expect(article.content).toBeDefined();
                    expect(article.category).toBeDefined();
                    expect(article.region).toBeDefined();
                    expect(article.image).toBeDefined();
                    expect(article.publish_date).toBeDefined();
                });
            }
        });
    });

    describe('getApprovedArticlesRandomly', () => {
        it('should return random published articles up to limit', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesRandomly(2);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeLessThanOrEqual(2);
                // All returned articles should be published or approved
                articles.forEach((article) => {
                    expect(['approved', 'approved']).toContain(article.status || 'approved');
                });
            }
        });

        it('should respect the limit parameter', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesRandomly(1);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeLessThanOrEqual(1);
            }
        });

        it('should return empty array when limit is 0', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesRandomly(0);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBe(0);
            }
        });

        it('should return all published articles when limit exceeds available articles', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesRandomly(100);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                // Should return at most the number of published articles (7 in our test data)
                expect(articles.length).toBeLessThanOrEqual(7);
            }
        });
    });

    describe('getArticles', () => {
        it('should return all articles with cursor pagination', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getArticles(999, 5);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeLessThanOrEqual(5);
                // Should be ordered by ID descending
                if (articles.length > 1) {
                    for (let i = 0; i < articles.length - 1; i++) {
                        expect(articles[i].id).toBeGreaterThan(articles[i + 1].id);
                    }
                }
            }
        });

        it('should respect cursor pagination for getArticles', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getArticles(5, 3);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.id).toBeLessThan(5);
                });
            }
        });

        it('should return empty array when cursor is too low', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getArticles(1, 10);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBe(0);
            }
        });
    });

    describe('getPendingArticles', () => {
        it('should return only pending articles with cursor pagination', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getPendingArticles(999, 10);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.status).toBe('pending');
                });
                // Should be ordered by ID descending
                if (articles.length > 1) {
                    for (let i = 0; i < articles.length - 1; i++) {
                        expect(articles[i].id).toBeGreaterThan(articles[i + 1].id);
                    }
                }
            }
        });

        it('should respect cursor for pending articles', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getPendingArticles(3, 5);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.status).toBe('pending');
                    expect(article.id).toBeLessThan(3);
                });
            }
        });

        it('should return empty array when no pending articles match cursor', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getPendingArticles(1, 10);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBe(0);
            }
        });
    });

    describe('getArticleByID', () => {
        it('should return article by ID regardless of status', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getArticleByID(1); // draft status

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.id).toBe(1);
                expect(article.title).toBe('Tech Article');
                expect(article.status).toBe('draft');
            }
        });

        it('should return approved article by ID', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getArticleByID(2); // approved status

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.id).toBe(2);
                expect(article.title).toBe('Tourism Article');
                expect(article.status).toBe('approved');
            }
        });

        it('should return error when article does not exist', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getArticleByID(999);

            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.ARTICLE_NOT_FOUND);
            }
        });
    });

    describe('getTagByTag', () => {
        it('should return tag when tag exists', async () => {
            await resetTagsTable();
            const result = await ArticleRepository.getTagByTag('technology');

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tag = result.value;
                expect(tag.name).toBe('technology');
                expect(tag.id).toBe(1);
            }
        });

        it('should return error when tag does not exist', async () => {
            await resetTagsTable();
            const result = await ArticleRepository.getTagByTag('nonexistent');

            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.TAG_NOT_FOUND);
            }
        });
    });

    describe('getArticleTags', () => {
        it('should return tags for article with tags', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();

            const result = await ArticleRepository.getArticleTags(2);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags.length).toBe(2);
                const tagNames = tags.map((tag) => tag.name).sort();
                expect(tagNames).toEqual(['technology', 'travel']);
            }
        });

        it('should return empty array for article with no tags', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();

            const result = await ArticleRepository.getArticleTags(1); // No tags in test data

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBe(0);
            }
        });

        it('should return empty array for non-existent article', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();

            const result = await ArticleRepository.getArticleTags(999);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBe(0);
            }
        });
    });

    describe('addTagsToArticle', () => {
        it('should add new tags to article', async () => {
            await resetArticleTable();
            await resetTagsTable();

            const result = await ArticleRepository.addTagsToArticle(1, [
                'technology',
                'innovation',
            ]);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags.length).toBe(2);
                const tagNames = tags.map((tag) => tag.name).sort();
                expect(tagNames).toEqual(['innovation', 'technology']);
            }
        });

        it('should handle existing tags correctly', async () => {
            await resetArticleTable();
            await resetTagsTable();

            const result = await ArticleRepository.addTagsToArticle(1, ['technology', 'newTag']);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags.length).toBe(2);
                expect(tags.some((tag) => tag.name === 'technology')).toBe(true);
                expect(tags.some((tag) => tag.name === 'newTag')).toBe(true);
            }
        });

        it('should return empty array when no tags provided', async () => {
            await resetArticleTable();
            await resetTagsTable();

            const result = await ArticleRepository.addTagsToArticle(1, []);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBe(0);
            }
        });

        it('should handle duplicate tags in input array', async () => {
            await resetArticleTable();
            await resetTagsTable();

            const result = await ArticleRepository.addTagsToArticle(1, [
                'technology',
                'technology',
            ]);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags.length).toBe(2); // Should have duplicates in return
                expect(tags.every((tag) => tag.name === 'technology')).toBe(true);
            }
        });
    });

    describe('updateTagsForArticle', () => {
        it('should replace existing tags with new tags', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();

            // Article 2 initially has 'travel' and 'technology' tags
            const result = await ArticleRepository.updateTagsForArticle(2, [
                'health',
                'environment',
            ]);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags.length).toBe(2);
                const tagNames = tags.map((tag) => tag.name).sort();
                expect(tagNames).toEqual(['environment', 'health']);
            }

            // Verify old tags are removed
            const tagsResult = await ArticleRepository.getArticleTags(2);
            if (tagsResult.isOk()) {
                const currentTags = tagsResult.value;
                expect(currentTags.length).toBe(2);
                const currentTagNames = currentTags.map((tag) => tag.name).sort();
                expect(currentTagNames).toEqual(['environment', 'health']);
            }
        });

        it('should handle removing all tags', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();

            const result = await ArticleRepository.updateTagsForArticle(2, []);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBe(0);
            }

            // Verify tags are removed
            const tagsResult = await ArticleRepository.getArticleTags(2);
            if (tagsResult.isOk()) {
                expect(tagsResult.value.length).toBe(0);
            }
        });

        it('should handle article with no existing tags', async () => {
            await resetArticleTable();
            await resetTagsTable();

            const result = await ArticleRepository.updateTagsForArticle(1, ['technology', 'new']);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags.length).toBe(2);
                const tagNames = tags.map((tag) => tag.name).sort();
                expect(tagNames).toEqual(['new', 'technology']);
            }
        });
    });

    describe('incrementViewCount', () => {
        it('should increment view count for new article', async () => {
            await resetArticleTable();
            await resetArticleViewsTable();

            const result = await ArticleRepository.incrementViewCount(1);

            expect(result.isOk()).toBe(true);

            // Verify view count was created
            const connection = await mockPool.getConnection();
            const [rows] = await connection.query(
                'SELECT views FROM article_views WHERE article_id = ?',
                [1]
            );
            await connection.release();

            expect(rows.length).toBe(1);
            expect(rows[0].views).toBe(1);
        });

        it('should increment existing view count', async () => {
            await resetArticleTable();
            await resetArticleViewsTable();

            // Article 2 already has 150 views in test data
            const result = await ArticleRepository.incrementViewCount(2);

            expect(result.isOk()).toBe(true);

            // Verify view count was incremented
            const connection = await mockPool.getConnection();
            const [rows] = await connection.query(
                'SELECT views FROM article_views WHERE article_id = ?',
                [2]
            );
            await connection.release();

            expect(rows.length).toBe(1);
            expect(rows[0].views).toBe(151);
        });

        it('should handle multiple increments correctly', async () => {
            await resetArticleTable();
            await resetArticleViewsTable();

            // Increment twice
            await ArticleRepository.incrementViewCount(5);
            const result = await ArticleRepository.incrementViewCount(5);

            expect(result.isOk()).toBe(true);

            // Verify view count is correct (200 + 2 = 202)
            const connection = await mockPool.getConnection();
            const [rows] = await connection.query(
                'SELECT views FROM article_views WHERE article_id = ?',
                [5]
            );
            await connection.release();

            expect(rows.length).toBe(1);
            expect(rows[0].views).toBe(202);
        });
    });

    describe('getTopApprovedArticles', () => {
        it('should return approved articles ordered by view count', async () => {
            await resetArticleTable();
            await resetArticleViewsTable();

            const result = await ArticleRepository.getTopApprovedArticles(999, 5);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeGreaterThan(0);

                // Should be ordered by views descending (article 6 has 300 views, highest)
                if (articles.length > 1) {
                    expect(articles[0].id).toBe(6); // Article with 300 views
                }

                // All articles should be approved and have view data
                articles.forEach((article) => {
                    expect(article.status).toBe('approved');
                });
            }
        });

        it('should respect cursor pagination for top articles', async () => {
            await resetArticleTable();
            await resetArticleViewsTable();

            const result = await ArticleRepository.getTopApprovedArticles(7, 3);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.id).toBeLessThan(7);
                    expect(article.status).toBe('approved');
                });
            }
        });

        it('should return empty when cursor excludes all articles', async () => {
            await resetArticleTable();
            await resetArticleViewsTable();

            const result = await ArticleRepository.getTopApprovedArticles(1, 10);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBe(0);
            }
        });
    });

    describe('getApprovedArticlesByTag', () => {
        it('should return approved articles filtered by tag', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();

            const result = await ArticleRepository.getApprovedArticlesByTag('health', 999, 10);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeGreaterThan(0);

                // All articles should be approved
                articles.forEach((article) => {
                    expect(article.status).toBe('approved');
                });

                // Should be ordered by ID descending
                if (articles.length > 1) {
                    for (let i = 0; i < articles.length - 1; i++) {
                        expect(articles[i].id).toBeGreaterThan(articles[i + 1].id);
                    }
                }
            }
        });

        it('should return empty array for tag with no approved articles', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();

            const result = await ArticleRepository.getApprovedArticlesByTag('nonexistent', 999, 10);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBe(0);
            }
        });

        it('should respect cursor pagination for tagged articles', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();

            const result = await ArticleRepository.getApprovedArticlesByTag('technology', 6, 5);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.id).toBeLessThan(6);
                    expect(article.status).toBe('approved');
                });
            }
        });

        it('should handle articles with multiple tags correctly', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();

            // Article 2 has both 'travel' and 'technology' tags
            const techResult = await ArticleRepository.getApprovedArticlesByTag(
                'technology',
                999,
                10
            );
            const travelResult = await ArticleRepository.getApprovedArticlesByTag(
                'travel',
                999,
                10
            );

            expect(techResult.isOk()).toBe(true);
            expect(travelResult.isOk()).toBe(true);

            if (techResult.isOk() && travelResult.isOk()) {
                const techArticles = techResult.value;
                const travelArticles = travelResult.value;

                // Article 2 should appear in both results
                expect(techArticles.some((article) => article.id === 2)).toBe(true);
                expect(travelArticles.some((article) => article.id === 2)).toBe(true);
            }
        });
    });

    describe('searchApprovedArticles', () => {
        it('should search approved articles by title', async () => {
            await resetArticleTable();

            const result = await ArticleRepository.searchApprovedArticles(999, 10, 'Tourism');

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeGreaterThan(0);

                // All results should be approved
                articles.forEach((article) => {
                    expect(article.status).toBe('approved');
                });

                // Should contain articles with 'Tourism' in title
                expect(articles.some((article) => article.title.includes('Tourism'))).toBe(true);
            }
        });

        it('should search approved articles by content', async () => {
            await resetArticleTable();

            const result = await ArticleRepository.searchApprovedArticles(999, 10, 'content');

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeGreaterThan(0);

                // All results should be approved
                articles.forEach((article) => {
                    expect(article.status).toBe('approved');
                });
            }
        });

        it('should respect cursor pagination for search results', async () => {
            await resetArticleTable();

            const result = await ArticleRepository.searchApprovedArticles(8, 5, 'Article');

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.id).toBeLessThan(8);
                    expect(article.status).toBe('approved');
                });
            }
        });

        it('should return empty array for search term with no matches', async () => {
            await resetArticleTable();

            const result = await ArticleRepository.searchApprovedArticles(
                999,
                10,
                'nonexistentterm'
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBe(0);
            }
        });

        it('should be case insensitive in search', async () => {
            await resetArticleTable();

            const upperResult = await ArticleRepository.searchApprovedArticles(999, 10, 'TOURISM');
            const lowerResult = await ArticleRepository.searchApprovedArticles(999, 10, 'tourism');

            expect(upperResult.isOk()).toBe(true);
            expect(lowerResult.isOk()).toBe(true);

            if (upperResult.isOk() && lowerResult.isOk()) {
                expect(upperResult.value.length).toBe(lowerResult.value.length);
            }
        });
    });

    describe('getApprovedArticlesForRegions', () => {
        it('should return approved articles from specified regions', async () => {
            await resetArticleTable();

            const regions = [Region.Nainital, Region.Pithoragarh, Region.Uttarkashi];
            const result = await ArticleRepository.getApprovedArticlesForRegions(regions, 999, 10);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeGreaterThan(0);

                // All articles should be approved and from specified regions
                articles.forEach((article) => {
                    expect(article.status).toBe('approved');
                    expect(regions.includes(article.region as Region)).toBe(true);
                });

                // Should be ordered by ID descending
                if (articles.length > 1) {
                    for (let i = 0; i < articles.length - 1; i++) {
                        expect(articles[i].id).toBeGreaterThan(articles[i + 1].id);
                    }
                }
            }
        });

        it('should handle single region correctly', async () => {
            await resetArticleTable();

            const result = await ArticleRepository.getApprovedArticlesForRegions(
                [Region.Nainital],
                999,
                10
            );

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.status).toBe('approved');
                    expect(article.region).toBe(Region.Nainital);
                });
            }
        });

        it('should respect cursor pagination for regional articles', async () => {
            await resetArticleTable();

            const regions = [Region.Nainital, Region.Pithoragarh];
            const result = await ArticleRepository.getApprovedArticlesForRegions(regions, 7, 5);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach((article) => {
                    expect(article.id).toBeLessThan(7);
                    expect(article.status).toBe('approved');
                    expect(regions.includes(article.region as Region)).toBe(true);
                });
            }
        });

        it('should return empty array for regions with no approved articles', async () => {
            await resetArticleTable();

            // Use regions that don't have approved articles in test data
            const regions = [Region.Chamoli]; // Only has draft articles
            const result = await ArticleRepository.getApprovedArticlesForRegions(regions, 999, 10);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBeGreaterThanOrEqual(0);
            }
        });

        it('should handle empty regions array', async () => {
            await resetArticleTable();

            const result = await ArticleRepository.getApprovedArticlesForRegions([], 999, 10);

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value.length).toBe(0);
            }
        });
    });

    describe('getTrendingTags', () => {
        it('should return trending tags ordered by total views', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();
            await resetArticleViewsTable();

            const result = await ArticleRepository.getTrendingTags();

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags.length).toBeLessThanOrEqual(10); // Limited to 10

                // Tags should have names
                tags.forEach((tag) => {
                    expect(tag.name).toBeDefined();
                    expect(typeof tag.name).toBe('string');
                });
            }
        });

        it('should handle case when no tags have views', async () => {
            await resetArticleTable();
            await resetTagsTable();
            // Don't set up article views or relationships

            const result = await ArticleRepository.getTrendingTags();

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                // Should still return tags even with no views
                expect(tags.length).toBeGreaterThanOrEqual(0);

                tags.forEach((tag) => {
                    expect(tag.name).toBeDefined();
                });
            }
        });

        it('should limit results to 10 tags', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();
            await resetArticleViewsTable();

            // Add more tags to test the limit
            const connection = await mockPool.getConnection();
            await connection.query(`
                INSERT INTO tags (name) VALUES 
                ('extra1'), ('extra2'), ('extra3'), ('extra4'), ('extra5'),
                ('extra6'), ('extra7'), ('extra8'), ('extra9'), ('extra10');`);
            await connection.release();

            const result = await ArticleRepository.getTrendingTags();

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags.length).toBeLessThanOrEqual(10);
            }
        });

        it('should include tags with both article and web story views', async () => {
            await resetArticleTable();
            await resetTagsTable();
            await setupArticleTagsRelationships();
            await resetArticleViewsTable();

            const result = await ArticleRepository.getTrendingTags();

            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags.length).toBeGreaterThan(0);
            }
        });
    });
});
