-- Many-to-many volunteer signups; each user can join each project once.
CREATE TABLE IF NOT EXISTS project_volunteer (
    user_id INTEGER NOT NULL REFERENCES app_user(user_id) ON DELETE CASCADE,
    project_id INTEGER NOT NULL REFERENCES service_project(project_id) ON DELETE CASCADE,
    signed_up_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, project_id)
);
CREATE INDEX IF NOT EXISTS project_volunteer_project_id ON project_volunteer (project_id);
