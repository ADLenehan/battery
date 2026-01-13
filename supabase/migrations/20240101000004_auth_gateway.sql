-- ============================================================================
-- AUTH GATEWAY SCHEMA
-- Adds support for protecting deployed apps with SSO authentication
-- ============================================================================

-- Add gateway configuration columns to projects
ALTER TABLE projects ADD COLUMN IF NOT EXISTS gateway_enabled BOOLEAN DEFAULT true;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS gateway_url TEXT;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS vercel_bypass_secret_id UUID;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS public_access BOOLEAN DEFAULT false;

-- ============================================================================
-- GATEWAY SESSIONS
-- Tracks active gateway sessions for deployed apps
-- ============================================================================
CREATE TABLE IF NOT EXISTS gateway_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_accessed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gateway_sessions_token ON gateway_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_gateway_sessions_expires ON gateway_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_gateway_sessions_project ON gateway_sessions(project_id);

-- ============================================================================
-- VAULT FUNCTION: Store Bypass Secret
-- Stores the Vercel bypass secret in the vault for a project
-- ============================================================================
CREATE OR REPLACE FUNCTION store_bypass_secret(
    p_project_id UUID,
    p_secret TEXT
) RETURNS UUID AS $$
DECLARE
    v_secret_id UUID;
    v_secret_name TEXT;
BEGIN
    -- Create unique secret name
    v_secret_name := 'battery_bypass_' || p_project_id::TEXT;

    -- Delete existing secret if any
    DELETE FROM vault.secrets WHERE name = v_secret_name;

    -- Create new vault secret
    INSERT INTO vault.secrets (name, secret)
    VALUES (v_secret_name, p_secret)
    RETURNING id INTO v_secret_id;

    -- Update project with secret reference
    UPDATE projects
    SET vercel_bypass_secret_id = v_secret_id
    WHERE id = p_project_id;

    RETURN v_secret_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- VAULT FUNCTION: Get Bypass Secret
-- Retrieves the decrypted bypass secret for a project
-- ============================================================================
CREATE OR REPLACE FUNCTION get_bypass_secret(
    p_project_id UUID
) RETURNS TEXT AS $$
DECLARE
    v_secret_id UUID;
    v_decrypted TEXT;
BEGIN
    -- Get secret ID from project
    SELECT vercel_bypass_secret_id INTO v_secret_id
    FROM projects
    WHERE id = p_project_id;

    IF v_secret_id IS NULL THEN
        RETURN NULL;
    END IF;

    -- Decrypt and return
    SELECT decrypted_secret INTO v_decrypted
    FROM vault.decrypted_secrets
    WHERE id = v_secret_id;

    RETURN v_decrypted;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- FUNCTION: Validate Gateway Session
-- Validates a session token and returns user/project info if valid
-- ============================================================================
CREATE OR REPLACE FUNCTION validate_gateway_session(
    p_session_token TEXT
) RETURNS TABLE (
    user_id UUID,
    project_id UUID,
    organization_id TEXT,
    is_valid BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        gs.user_id,
        gs.project_id,
        p.organization_id,
        (gs.expires_at > NOW()) AS is_valid
    FROM gateway_sessions gs
    JOIN projects p ON p.id = gs.project_id
    WHERE gs.session_token = p_session_token;

    -- Update last accessed time
    UPDATE gateway_sessions
    SET last_accessed_at = NOW()
    WHERE session_token = p_session_token
    AND expires_at > NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- FUNCTION: Create Gateway Session
-- Creates a new gateway session for a user accessing a project
-- ============================================================================
CREATE OR REPLACE FUNCTION create_gateway_session(
    p_project_id UUID,
    p_user_id UUID,
    p_session_token TEXT,
    p_expires_in_seconds INTEGER DEFAULT 604800  -- 7 days
) RETURNS UUID AS $$
DECLARE
    v_session_id UUID;
BEGIN
    INSERT INTO gateway_sessions (project_id, user_id, session_token, expires_at)
    VALUES (p_project_id, p_user_id, p_session_token, NOW() + (p_expires_in_seconds || ' seconds')::INTERVAL)
    RETURNING id INTO v_session_id;

    RETURN v_session_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- FUNCTION: Cleanup Expired Sessions
-- Removes expired gateway sessions (call periodically)
-- ============================================================================
CREATE OR REPLACE FUNCTION cleanup_expired_gateway_sessions()
RETURNS INTEGER AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    DELETE FROM gateway_sessions
    WHERE expires_at < NOW();

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    RETURN v_deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- FUNCTION: Check User Has Project Access
-- Verifies a user belongs to the organization that owns the project
-- ============================================================================
CREATE OR REPLACE FUNCTION user_has_project_access(
    p_user_id UUID,
    p_project_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
    v_org_id TEXT;
    v_has_access BOOLEAN;
BEGIN
    -- Get project's organization ID
    SELECT organization_id INTO v_org_id
    FROM projects
    WHERE id = p_project_id;

    IF v_org_id IS NULL THEN
        RETURN FALSE;
    END IF;

    -- Check if user is a member of the organization
    SELECT EXISTS (
        SELECT 1
        FROM org_members om
        JOIN organizations o ON o.id = om.organization_id
        WHERE om.user_id = p_user_id
        AND o.workos_org_id = v_org_id
    ) INTO v_has_access;

    RETURN v_has_access;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
