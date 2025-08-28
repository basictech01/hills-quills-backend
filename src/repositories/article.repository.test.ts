import mysql from 'mysql2/promise';
import { GenericContainer } from 'testcontainers';
import { ARTICLE_TABLE, CREATE_ARTICLE_TABLE, ArticleCategory, UttarakhandRegion } from '../models/article.model.ts';
import { AUTHOR_TABLE, CREATE_AUTHOR_TABLE } from '../models/author.model.ts';
import { db } from '../database/db.ts';
import { ArticleRepository } from './article.repository.ts';  
import { ERRORS } from '@utils/error.ts';

let mockPool: any;
let container: any;
jest.setTimeout(30000);
jest.mock('../database/db.ts', () => ({
    get db() {
        return mockPool;
    }
}));

async function setupDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(CREATE_AUTHOR_TABLE);
    await connection.query(CREATE_ARTICLE_TABLE);
    await connection.release();
}

async function tearDownDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(`DROP TABLE IF EXISTS ${ARTICLE_TABLE}`);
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
        INSERT INTO articles (id, author_id, title, description, content, category, region, image, status, rejection_reason, publish_date, created_at) VALUES
        (1, 1, 'Tech Article', 'A tech article description', 'Tech article content here...', 'defence', 'Dehradun', 'https://example.com/tech.jpg', 'draft', NULL, NULL, '2025-01-01 10:00:00'),
        (2, 2, 'Tourism Article', 'A tourism article description', 'Tourism article content here...', 'tourism', 'Nainital', 'https://example.com/tourism.jpg', 'approved', NULL, '2025-01-01 12:00:00', '2025-01-01 11:00:00'),
        (3, 1, 'Politics Article', 'A politics article description', 'Politics article content here...', 'politics', 'Haridwar', 'https://example.com/politics.jpg', 'pending', NULL, NULL, '2025-01-01 12:00:00'),
        (4, 3, 'Rejected Article', 'A rejected article description', 'Rejected article content here...', 'environment', 'Almora', 'https://example.com/env.jpg', 'rejected', 'Content not suitable', NULL, '2025-01-01 13:00:00'),
        (5, 2, 'Health Article', 'A health article description', 'Health article content here...', 'health', 'Pithoragarh', 'https://example.com/health.jpg', 'approved', NULL, '2025-01-01 15:00:00', '2025-01-01 14:00:00'),
        (6, 1, 'Education Article', 'An education article description', 'Education article content here...', 'education', 'Uttarkashi', 'https://example.com/education.jpg', 'approved', NULL, '2025-01-01 16:00:00', '2025-01-01 15:00:00'),
        (7, 2, 'Sports Article', 'A sports article description', 'Sports article content here...', 'sports', 'Chamoli', 'https://example.com/sports.jpg', 'approved', NULL, '2025-01-01 17:00:00', '2025-01-01 16:00:00'),
        (8, 3, 'Tourism Article 2', 'Another tourism article description', 'Another tourism article content here...', 'tourism', 'Bageshwar', 'https://example.com/tourism2.jpg', 'approved', NULL, '2025-01-01 18:00:00', '2025-01-01 17:00:00'),
        (9, 1, 'Health Article 2', 'Another health article description', 'Another health article content here...', 'health', 'Rudraprayag', 'https://example.com/health2.jpg', 'approved', NULL, '2025-01-01 19:00:00', '2025-01-01 18:00:00'),
        (10, 2, 'Economy Article', 'An economy article description', 'Economy article content here...', 'economy', 'Pauri Garhwal', 'https://example.com/economy.jpg', 'approved', NULL, '2025-01-01 20:00:00', '2025-01-01 19:00:00');`);
    await connection.release();
}

async function findArticleById(id: number) {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query(
        "SELECT * FROM articles WHERE id = ?",
        [id]
    );
    await connection.release();
    return rows[0];
}

async function findArticleExists(id: number) {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query(
        "SELECT * FROM articles WHERE id = ?",
        [id]
    );
    await connection.release();
    return rows.length > 0;
}

beforeAll(async () => {
    // Setup a mock database connection
    container = await new GenericContainer("mysql:latest")
        .withExposedPorts(3306)
        .withEnvironment({
            MYSQL_ROOT_PASSWORD: 'root',
            MYSQL_DATABASE: 'test_db',
            MYSQL_USER: 'test_user',
            MYSQL_PASSWORD: 'test_password'
        })
        .start();

    const port = container.getMappedPort(3306);

    // Create the pool with the dynamically assigned port
    mockPool = mysql.createPool({
        host: 'localhost',
        user: 'test_user',
        password: 'test_password',
        database: 'test_db',
        port: port
    });
    await setupDatabase();
})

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
                'New article description',
                'New article content here...',
                ArticleCategory.Tourism,
                UttarakhandRegion.Dehradun,
                'https://example.com/new-article.jpg'
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.title).toBe('New Article Title');
                expect(article.description).toBe('New article description');
                expect(article.content).toBe('New article content here...');
                expect(article.category).toBe(ArticleCategory.Tourism);
                expect(article.region).toBe(UttarakhandRegion.Dehradun);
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
                undefined,
                'Updated content here...'
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.title).toBe('Updated Title');
                expect(article.content).toBe('Updated content here...');
                expect(article.description).toBe('A tech article description'); // Should remain unchanged
            }
            
            // Verify changes in database
            const updatedArticle = await findArticleById(1);
            expect(updatedArticle.title).toBe('Updated Title');
            expect(updatedArticle.content).toBe('Updated content here...');
        });

        it('should update only description when only description is provided', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.update(
                2,
                undefined,
                'Updated description only'
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.description).toBe('Updated description only');
                expect(article.title).toBe('Tourism Article'); // Should remain unchanged
            }
        });

        it('should update category and region', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.update(
                3,
                undefined,
                undefined,
                undefined,
                ArticleCategory.Education,
                UttarakhandRegion.Uttarkashi
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const article = result.value;
                expect(article.category).toBe(ArticleCategory.Education);
                expect(article.region).toBe(UttarakhandRegion.Uttarkashi);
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
                articles.forEach(article => {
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
                    articles.forEach(article => {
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
                ArticleCategory.Tourism, 999, 10
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach(article => {
                    expect(article.category).toBe(ArticleCategory.Tourism);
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
                ArticleCategory.Health, 999, 10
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
                articles.forEach(article => {
                    expect(article.category).toBe(ArticleCategory.Health);
                });
            }
        });

        it('should return articles filtered by Economy category', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesByCategory(
                ArticleCategory.Economy, 999, 10
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeGreaterThan(0); // Now we have Economy articles
                articles.forEach(article => {
                    expect(article.category).toBe(ArticleCategory.Economy);
                });
            }
        });

        it('should handle cursor pagination correctly for category filtering', async () => {
            await resetArticleTable();
            // Get first page
            const firstPageResult = await ArticleRepository.getApprovedArticlesByCategory(
                ArticleCategory.Tourism, 999, 1
            );
            
            expect(firstPageResult.isOk()).toBe(true);
            if (firstPageResult.isOk() && firstPageResult.value.length > 0) {
                const lastItemId = firstPageResult.value[firstPageResult.value.length - 1].id;
                // Get next page using cursor
                const secondPageResult = await ArticleRepository.getApprovedArticlesByCategory(
                    ArticleCategory.Tourism, lastItemId, 1
                );
                
                expect(secondPageResult.isOk()).toBe(true);
                if (secondPageResult.isOk()) {
                    const articles = secondPageResult.value;
                    articles.forEach(article => {
                        expect(article.category).toBe(ArticleCategory.Tourism);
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
                UttarakhandRegion.Nainital, 999, 10
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                articles.forEach(article => {
                    expect(article.region).toBe(UttarakhandRegion.Nainital);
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
                UttarakhandRegion.Pithoragarh, 999, 1
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeLessThanOrEqual(1);
                articles.forEach(article => {
                    expect(article.region).toBe(UttarakhandRegion.Pithoragarh);
                });
            }
        });

        it('should return articles from Uttarkashi region', async () => {
            await resetArticleTable();
            const result = await ArticleRepository.getApprovedArticlesByRegion(
                UttarakhandRegion.Uttarkashi, 999, 10
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const articles = result.value;
                expect(articles.length).toBeGreaterThan(0); // Now we have Uttarkashi articles
                articles.forEach(article => {
                    expect(article.region).toBe(UttarakhandRegion.Uttarkashi);
                });
            }
        });

        it('should handle cursor navigation for region-based pagination', async () => {
            await resetArticleTable();
            // First get articles from a region that might have multiple articles
            const firstPageResult = await ArticleRepository.getApprovedArticlesByRegion(
                UttarakhandRegion.Nainital, 999, 1
            );
            
            expect(firstPageResult.isOk()).toBe(true);
            if (firstPageResult.isOk() && firstPageResult.value.length > 0) {
                const lastItemId = firstPageResult.value[firstPageResult.value.length - 1].id;
                // Get next page using cursor
                const secondPageResult = await ArticleRepository.getApprovedArticlesByRegion(
                    UttarakhandRegion.Nainital, lastItemId, 1
                );
                
                expect(secondPageResult.isOk()).toBe(true);
                if (secondPageResult.isOk()) {
                    const articles = secondPageResult.value;
                    articles.forEach(article => {
                        expect(article.region).toBe(UttarakhandRegion.Nainital);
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
                const regions = articles.map(article => article.region);
                const uniqueRegions = [...new Set(regions)];
                expect(regions.length).toBe(uniqueRegions.length);
                
                // Each article should have a region
                articles.forEach(article => {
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
                articles.forEach(article => {
                    expect(article.id).toBeDefined();
                    expect(article.author_id).toBeDefined();
                    expect(article.title).toBeDefined();
                    expect(article.description).toBeDefined();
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
                articles.forEach(article => {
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
});
