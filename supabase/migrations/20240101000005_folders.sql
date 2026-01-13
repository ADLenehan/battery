-- ============================================================================
-- PROJECT FOLDERS (hierarchical organization)
-- ============================================================================

CREATE TABLE IF NOT EXISTS project_folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    parent_folder_id UUID REFERENCES project_folders(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    description TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    -- Unique slug within parent context (root level or nested)
    UNIQUE(organization_id, parent_folder_id, slug)
);

-- ============================================================================
-- ADD FOLDER REFERENCE TO PROJECTS
-- ============================================================================

ALTER TABLE projects
ADD COLUMN IF NOT EXISTS folder_id UUID REFERENCES project_folders(id) ON DELETE SET NULL;

-- ============================================================================
-- INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_project_folders_org_id ON project_folders(organization_id);
CREATE INDEX IF NOT EXISTS idx_project_folders_parent_id ON project_folders(parent_folder_id);
CREATE INDEX IF NOT EXISTS idx_project_folders_slug ON project_folders(slug);
CREATE INDEX IF NOT EXISTS idx_projects_folder_id ON projects(folder_id);

-- ============================================================================
-- UPDATED_AT TRIGGER
-- ============================================================================

DROP TRIGGER IF EXISTS update_project_folders_updated_at ON project_folders;
CREATE TRIGGER update_project_folders_updated_at
BEFORE UPDATE ON project_folders
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- RLS
-- ============================================================================

ALTER TABLE project_folders ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- HELPER FUNCTION: Get folder path (breadcrumb)
-- ============================================================================

CREATE OR REPLACE FUNCTION get_folder_path(folder_id UUID)
RETURNS TEXT AS $$
DECLARE
    path_parts TEXT[] := '{}';
    current_id UUID := folder_id;
    folder_name TEXT;
    parent_id UUID;
BEGIN
    WHILE current_id IS NOT NULL LOOP
        SELECT pf.name, pf.parent_folder_id INTO folder_name, parent_id
        FROM project_folders pf
        WHERE pf.id = current_id;

        IF folder_name IS NOT NULL THEN
            path_parts := folder_name || path_parts;
        END IF;

        current_id := parent_id;
    END LOOP;

    RETURN array_to_string(path_parts, '/');
END;
$$ LANGUAGE plpgsql STABLE;

-- ============================================================================
-- HELPER FUNCTION: Get all descendant folder IDs (for cascading operations)
-- ============================================================================

CREATE OR REPLACE FUNCTION get_descendant_folder_ids(root_folder_id UUID)
RETURNS TABLE(folder_id UUID) AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE folder_tree AS (
        SELECT id FROM project_folders WHERE id = root_folder_id
        UNION ALL
        SELECT pf.id
        FROM project_folders pf
        JOIN folder_tree ft ON pf.parent_folder_id = ft.id
    )
    SELECT id FROM folder_tree;
END;
$$ LANGUAGE plpgsql STABLE;
