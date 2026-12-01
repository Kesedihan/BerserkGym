CREATE TABLE story_collections (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(60) NOT NULL CHECK (length(trim(name)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_story_collections_user_created
    ON story_collections (user_id, created_at DESC);

CREATE TABLE story_collection_stories (
    collection_id BIGINT NOT NULL REFERENCES story_collections(id) ON DELETE CASCADE,
    story_id BIGINT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
    PRIMARY KEY (collection_id, story_id)
);

CREATE INDEX idx_story_collection_stories_story
    ON story_collection_stories (story_id);
