import mysql from 'mysql2/promise';
import { GenericContainer } from 'testcontainers';
import { db } from '../database/db.ts';
import { WebStoryRepository } from './web-story.repository.ts';
import { ERRORS } from '@utils/error.ts';
import { Status } from '../types/status.ts';
import { Region } from '../types/region.ts';
import { Category } from '../types/category.ts';
import { CREATE_WEB_STORIES_TABLE, CREATE_SLIDES_TABLE, CREATE_WEB_STORY_TAGS_TABLE } from '../models/web_story.model.ts';
import { CREATE_TAGS_TABLE } from '../models/tag.model.ts';

let mockPool: any;
let container: any;
jest.setTimeout(30000);
jest.mock('../database/db.ts', () => ({
    get db() {
        return mockPool;
    }
}));

const WEB_STORIES_TABLE = 'web_stories';
const SLIDES_TABLE = 'slides';
const TAGS_TABLE = 'tags';
const WEB_STORY_TAGS_TABLE = 'web_story_tags';

async function setupDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(CREATE_WEB_STORIES_TABLE);
    await connection.query(CREATE_SLIDES_TABLE);
    await connection.query(CREATE_TAGS_TABLE);
    await connection.query(CREATE_WEB_STORY_TAGS_TABLE);
    await connection.release();
}

async function tearDownDatabase() {
    const connection = await mockPool.getConnection();
    await connection.query(`DROP TABLE IF EXISTS ${WEB_STORY_TAGS_TABLE}`);
    await connection.query(`DROP TABLE IF EXISTS ${SLIDES_TABLE}`);
    await connection.query(`DROP TABLE IF EXISTS ${TAGS_TABLE}`);
    await connection.query(`DROP TABLE IF EXISTS ${WEB_STORIES_TABLE}`);
    await connection.release();
}

async function resetWebStoriesTable() {
    const connection = await mockPool.getConnection();
    await connection.query(`DELETE FROM ${WEB_STORIES_TABLE}`);
    await connection.query(`
        INSERT INTO web_stories (id, author_id, title, cover_image_url, status, region, category, rejection_reason, created_at, updated_at) VALUES
        (1, 1, 'Story 1', 'https://example.com/cover1.jpg', 'draft', 'Dehradun', 'tourism', null, '2025-01-01 10:00:00', '2025-01-01 10:00:00'),
        (2, 1, 'Story 2', 'https://example.com/cover2.jpg', 'approved', 'Nainital', 'culture', null, '2025-01-01 11:00:00', '2025-01-01 11:00:00'),
        (3, 2, 'Story 3', 'https://example.com/cover3.jpg', 'rejected', 'Almora', 'politics', 'Contains inappropriate content', '2025-01-01 12:00:00', '2025-01-01 12:00:00'),
        (4, 2, 'Story 4', 'https://example.com/cover4.jpg', 'pending', 'Haridwar', 'education', null, '2025-01-01 13:00:00', '2025-01-01 13:00:00'),
        (5, 3, 'Story 5', 'https://example.com/cover5.jpg', 'approved', 'Champawat', 'environment', null, '2025-01-01 14:00:00', '2025-01-01 14:00:00')
    `);
    await connection.release();
}

async function resetSlidesTable() {
    const connection = await mockPool.getConnection();
    await connection.query(`DELETE FROM ${SLIDES_TABLE}`);
    await connection.query(`
        INSERT INTO slides (id, web_story_id, image_url, caption, slide_order, duration) VALUES
        (1, 1, 'https://example.com/slide1.jpg', 'First slide', 1, 5),
        (2, 1, 'https://example.com/slide2.jpg', 'Second slide', 2, 7),
        (3, 2, 'https://example.com/slide3.jpg', 'Story 2 slide', 1, 6),
        (4, 3, 'https://example.com/slide4.jpg', 'Story 3 slide', 1, 4)
    `);
    await connection.release();
}

async function resetTagsTable() {
    const connection = await mockPool.getConnection();
    await connection.query(`DELETE FROM ${TAGS_TABLE}`);
    await connection.query(`DELETE FROM ${WEB_STORY_TAGS_TABLE}`);
    await connection.query(`
        INSERT INTO tags (id, name) VALUES
        (1, 'nature'),
        (2, 'adventure'),
        (3, 'culture'),
        (4, 'politics')
    `);
    await connection.query(`
        INSERT INTO web_story_tags (web_story_id, tag_id) VALUES
        (1, 1),
        (1, 2),
        (2, 3),
        (3, 4)
    `);
    await connection.release();
}

async function findWebStoryById(id: number) {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query(
        "SELECT * FROM web_stories WHERE id = ?",
        [id]
    );
    await connection.release();
    return rows[0];
}

async function findSlideById(id: number) {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query(
        "SELECT * FROM slides WHERE id = ?",
        [id]
    );
    await connection.release();
    return rows[0];
}

async function findTagByName(name: string) {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query(
        "SELECT * FROM tags WHERE name = ?",
        [name]
    );
    await connection.release();
    return rows[0];
}

async function getWebStoryTagsCount(webStoryId: number) {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query(
        "SELECT COUNT(*) as count FROM web_story_tags WHERE web_story_id = ?",
        [webStoryId]
    );
    await connection.release();
    return rows[0].count;
}

async function webStoryExists(id: number) {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query(
        "SELECT * FROM web_stories WHERE id = ?",
        [id]
    );
    await connection.release();
    return rows.length > 0;
}

async function slideExists(id: number) {
    const connection = await mockPool.getConnection();
    const [rows] = await connection.query(
        "SELECT * FROM slides WHERE id = ?",
        [id]
    );
    await connection.release();
    return rows.length > 0;
}

beforeAll(async () => {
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
    
    mockPool = mysql.createPool({
        host: 'localhost',
        user: 'test_user',
        password: 'test_password',
        database: 'test_db',
        port: port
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

describe('WebStoryRepository', () => {
    describe('getWebStories', () => {
        it('should return web stories with cursor pagination', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.getWebStories(10, 3);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const stories = result.value;
                expect(stories).toHaveLength(3);
                expect(stories[0].id).toBe(5); // Ordered by id DESC
                expect(stories[1].id).toBe(4);
                expect(stories[2].id).toBe(3);
            }
        });

        it('should return empty array when cursor is smaller than all ids', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.getWebStories(1, 10);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toHaveLength(0);
            }
        });

        it('should respect limit parameter', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.getWebStories(10, 2);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toHaveLength(2);
            }
        });
    });

    describe('getWebStoryById', () => {
        it('should return web story with matching id', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.getWebStoryById(2);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const story = result.value;
                expect(story.id).toBe(2);
                expect(story.title).toBe('Story 2');
                expect(story.author_id).toBe(1);
                expect(story.status).toBe('approved');
                expect(story.region).toBe('Nainital');
                expect(story.category).toBe('culture');
            }
        });

        it('should return WEB_STORY_NOT_FOUND error for non-existent id', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.getWebStoryById(999);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.WEB_STORY_NOT_FOUND);
            }
        });
    });

    describe('createWebStory', () => {
        it('should create a new web story and return it', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.createWebStory(
                1,
                'New Story',
                'https://example.com/new-cover.jpg',
                Status.Draft,
                Region.Dehradun,
                Category.Tourism
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const story = result.value;
                expect(story.title).toBe('New Story');
                expect(story.author_id).toBe(1);
                expect(story.cover_image_url).toBe('https://example.com/new-cover.jpg');
                expect(story.status).toBe('draft');
                expect(story.region).toBe('Dehradun');
                expect(story.category).toBe('tourism');
                expect(story.id).toBeDefined();

                // Verify story was created in database
                const dbStory = await findWebStoryById(story.id);
                expect(dbStory.title).toBe('New Story');
                expect(dbStory.author_id).toBe(1);
            }
        });
    });

    describe('getSlideByID', () => {
        it('should return slide with matching id', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.getSlideByID(2);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const slide = result.value;
                expect(slide.id).toBe(2);
                expect(slide.web_story_id).toBe(1);
                expect(slide.image_url).toBe('https://example.com/slide2.jpg');
                expect(slide.caption).toBe('Second slide');
                expect(slide.slide_order).toBe(2);
                expect(slide.duration).toBe(7);
            }
        });

        it('should return WEB_STORY_NOT_FOUND error for non-existent slide id', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.getSlideByID(999);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.WEB_STORY_NOT_FOUND);
            }
        });
    });

    describe('createSlide', () => {
        it('should create a new slide and return it', async () => {
            await resetWebStoriesTable();
            await resetSlidesTable();
            const result = await WebStoryRepository.createSlide(
                1,
                'https://example.com/new-slide.jpg',
                'New slide caption',
                3,
                8
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const slide = result.value;
                expect(slide.web_story_id).toBe(1);
                expect(slide.image_url).toBe('https://example.com/new-slide.jpg');
                expect(slide.caption).toBe('New slide caption');
                expect(slide.slide_order).toBe(3);
                expect(slide.duration).toBe(8);
                expect(slide.id).toBeDefined();

                // Verify slide was created in database
                const dbSlide = await findSlideById(slide.id);
                expect(dbSlide.web_story_id).toBe(1);
                expect(dbSlide.caption).toBe('New slide caption');
            }
        });
    });

    describe('addTagsToWebStory', () => {
        it('should add new tags to web story and return them', async () => {
            await resetWebStoriesTable();
            await resetTagsTable();
            const result = await WebStoryRepository.addTagsToWebStory(1, ['newTag1', 'newTag2']);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags).toHaveLength(2);
                expect(tags.some(tag => tag.name === 'newTag1')).toBe(true);
                expect(tags.some(tag => tag.name === 'newTag2')).toBe(true);
            }

            // Verify tags were created and linked
            const newTag1 = await findTagByName('newTag1');
            const newTag2 = await findTagByName('newTag2');
            expect(newTag1).toBeDefined();
            expect(newTag2).toBeDefined();
        });

        it('should return empty array when no tags provided', async () => {
            await resetWebStoriesTable();
            await resetTagsTable();
            const result = await WebStoryRepository.addTagsToWebStory(1, []);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toHaveLength(0);
            }
        });

        it('should handle existing tags correctly', async () => {
            await resetWebStoriesTable();
            await resetTagsTable();
            const result = await WebStoryRepository.addTagsToWebStory(2, ['culture', 'newTag']);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags).toHaveLength(2);
                expect(tags.some(tag => tag.name === 'culture')).toBe(true);
                expect(tags.some(tag => tag.name === 'newTag')).toBe(true);
            }
        });
    });

    describe('updateWebStoryStatus', () => {
        it('should update status and return updated web story', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.updateWebStoryStatus(1, Status.Approved, null);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const story = result.value;
                expect(story.id).toBe(1);
                expect(story.status).toBe('approved');
                expect(story.rejection_reason).toBeNull();
            }

            // Verify status was updated in database
            const dbStory = await findWebStoryById(1);
            expect(dbStory.status).toBe('approved');
        });

        it('should update status with rejection reason', async () => {
            await resetWebStoriesTable();
            const rejectionReason = 'Content needs improvement';
            const result = await WebStoryRepository.updateWebStoryStatus(1, Status.Rejected, rejectionReason);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const story = result.value;
                expect(story.status).toBe('rejected');
                expect(story.rejection_reason).toBe(rejectionReason);
            }

            // Verify in database
            const dbStory = await findWebStoryById(1);
            expect(dbStory.rejection_reason).toBe(rejectionReason);
        });

        it('should return WEB_STORY_NOT_FOUND for non-existent id', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.updateWebStoryStatus(999, Status.Approved, null);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.WEB_STORY_NOT_FOUND);
            }
        });
    });

    describe('deleteWebStory', () => {
        it('should delete web story and return it', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.deleteWebStory(5);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const deletedStory = result.value;
                expect(deletedStory.id).toBe(5);
                expect(deletedStory.title).toBe('Story 5');
            }

            // Verify story was deleted from database
            const storyExists = await webStoryExists(5);
            expect(storyExists).toBe(false);
        });

        it('should return WEB_STORY_NOT_FOUND for non-existent id', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.deleteWebStory(999);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.WEB_STORY_NOT_FOUND);
            }
        });
    });

    describe('getSlidesByWebStoryId', () => {
        it('should return slides for web story ordered by slide_order', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.getSlidesByWebStoryId(1);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const slides = result.value;
                expect(slides).toHaveLength(2);
                expect(slides[0].slide_order).toBe(1);
                expect(slides[1].slide_order).toBe(2);
                expect(slides[0].caption).toBe('First slide');
                expect(slides[1].caption).toBe('Second slide');
            }
        });

        it('should return empty array for web story with no slides', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.getSlidesByWebStoryId(999);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toHaveLength(0);
            }
        });
    });

    describe('deleteSlidesById', () => {
        it('should delete slide and return it', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.deleteSlidesById(2);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const deletedSlide = result.value;
                expect(deletedSlide.id).toBe(2);
                expect(deletedSlide.caption).toBe('Second slide');
            }

            // Verify slide was deleted from database
            const exists = await slideExists(2);
            expect(exists).toBe(false);
        });

        it('should return WEB_STORY_NOT_FOUND for non-existent slide id', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.deleteSlidesById(999);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.WEB_STORY_NOT_FOUND);
            }
        });
    });

    describe('getWebStoryTags', () => {
        it('should return tags for web story', async () => {
            await resetTagsTable();
            const result = await WebStoryRepository.getWebStoryTags(1);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags).toHaveLength(2);
                expect(tags.some(tag => tag.name === 'nature')).toBe(true);
                expect(tags.some(tag => tag.name === 'adventure')).toBe(true);
            }
        });

        it('should return empty array for web story with no tags', async () => {
            await resetTagsTable();
            const result = await WebStoryRepository.getWebStoryTags(999);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toHaveLength(0);
            }
        });
    });

    describe('getWebStoriesForRegions', () => {
        it('should return approved web stories for specified regions', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.getWebStoriesForRegions([Region.Nainital, Region.Champawat], 10, 5);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const stories = result.value;
                expect(stories).toHaveLength(2);
                expect(stories.every(story => story.status === 'approved')).toBe(true);
                expect(stories.every(story => 
                    story.region === 'Nainital' || story.region === 'Champawat'
                )).toBe(true);
            }
        });

        it('should return empty array when no approved stories in regions', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.getWebStoriesForRegions([Region.Almora], 10, 5);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toHaveLength(0); // Story 3 in Almora is rejected
            }
        });
    });

    describe('updateTagsForWebStory', () => {
        it('should replace existing tags with new ones', async () => {
            await resetTagsTable();
            const initialTagsCount = await getWebStoryTagsCount(1);
            expect(initialTagsCount).toBe(2);

            const result = await WebStoryRepository.updateTagsForWebStory(1, ['newTag1', 'newTag2', 'newTag3']);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const tags = result.value;
                expect(tags).toHaveLength(3);
                expect(tags.some(tag => tag.name === 'newTag1')).toBe(true);
                expect(tags.some(tag => tag.name === 'newTag2')).toBe(true);
                expect(tags.some(tag => tag.name === 'newTag3')).toBe(true);
            }

            // Verify old tags were removed and new ones added
            const finalTagsCount = await getWebStoryTagsCount(1);
            expect(finalTagsCount).toBe(3);
        });

        it('should handle empty tags array', async () => {
            await resetTagsTable();
            const result = await WebStoryRepository.updateTagsForWebStory(1, []);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toHaveLength(0);
            }

            // Verify all tags were removed
            const finalTagsCount = await getWebStoryTagsCount(1);
            expect(finalTagsCount).toBe(0);
        });
    });

    describe('updateWebStory', () => {
        it('should update title and return updated web story', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.updateWebStory(1, 'Updated Title');
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const story = result.value;
                expect(story.title).toBe('Updated Title');
                expect(story.id).toBe(1);
            }

            // Verify in database
            const dbStory = await findWebStoryById(1);
            expect(dbStory.title).toBe('Updated Title');
        });

        it('should update multiple fields', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.updateWebStory(
                1, 
                'New Title', 
                'https://example.com/new-cover.jpg',
                Status.Pending,
                undefined,
                Region.Haridwar,
                Category.Education
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const story = result.value;
                expect(story.title).toBe('New Title');
                expect(story.cover_image_url).toBe('https://example.com/new-cover.jpg');
                expect(story.status).toBe('pending');
                expect(story.region).toBe('Haridwar');
                expect(story.category).toBe('education');
            }
        });

        it('should update tags only and return web story', async () => {
            await resetWebStoriesTable();
            await resetTagsTable();
            const result = await WebStoryRepository.updateWebStory(1, undefined, undefined, undefined, ['newTag1']);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const story = result.value;
                expect(story.id).toBe(1);
                expect(story.title).toBe('Story 1'); // Original title unchanged
            }

            // Verify tags were updated
            const tagsResult = await WebStoryRepository.getWebStoryTags(1);
            expect(tagsResult.isOk()).toBe(true);
            if (tagsResult.isOk()) {
                expect(tagsResult.value).toHaveLength(1);
                expect(tagsResult.value[0].name).toBe('newTag1');
            }
        });

        it('should return INVALID_PARAMS when no fields to update', async () => {
            await resetWebStoriesTable();
            const result = await WebStoryRepository.updateWebStory(1);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.INVALID_PARAMS);
            }
        });
    });

    describe('getSlidesByIds', () => {
        it('should return slides with matching ids', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.getSlidesByIds([1, 3]);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const slides = result.value;
                expect(slides).toHaveLength(2);
                expect(slides.some(slide => slide.id === 1)).toBe(true);
                expect(slides.some(slide => slide.id === 3)).toBe(true);
            }
        });

        it('should return empty array for non-existent ids', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.getSlidesByIds([999, 998]);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                expect(result.value).toHaveLength(0);
            }
        });
    });

    describe('deleteSlidesByIds', () => {
        it('should delete slides and return them', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.deleteSlidesByIds([1, 2]);
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const deletedSlides = result.value;
                expect(deletedSlides).toHaveLength(2);
                expect(deletedSlides.some(slide => slide.id === 1)).toBe(true);
                expect(deletedSlides.some(slide => slide.id === 2)).toBe(true);
            }

            // Verify slides were deleted from database
            const slide1Exists = await slideExists(1);
            const slide2Exists = await slideExists(2);
            expect(slide1Exists).toBe(false);
            expect(slide2Exists).toBe(false);
        });
    });

    describe('updateSlide', () => {
        it('should update slide caption and return updated slide', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.updateSlide(1, undefined, 'Updated caption');
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const slide = result.value;
                expect(slide.id).toBe(1);
                expect(slide.caption).toBe('Updated caption');
                expect(slide.image_url).toBe('https://example.com/slide1.jpg'); // Unchanged
            }

            // Verify in database
            const dbSlide = await findSlideById(1);
            expect(dbSlide.caption).toBe('Updated caption');
        });

        it('should update multiple slide fields', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.updateSlide(
                1, 
                'https://example.com/updated-slide.jpg',
                'Updated caption',
                5,
                10
            );
            
            expect(result.isOk()).toBe(true);
            if (result.isOk()) {
                const slide = result.value;
                expect(slide.image_url).toBe('https://example.com/updated-slide.jpg');
                expect(slide.caption).toBe('Updated caption');
                expect(slide.slide_order).toBe(5);
                expect(slide.duration).toBe(10);
            }
        });

        it('should return INVALID_PARAMS when no fields to update', async () => {
            await resetSlidesTable();
            const result = await WebStoryRepository.updateSlide(1);
            
            expect(result.isErr()).toBe(true);
            if (result.isErr()) {
                expect(result.error).toBe(ERRORS.INVALID_PARAMS);
            }
        });
    });
});
