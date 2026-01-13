-- ============================================================================
-- CREDENTIAL VAULT FUNCTIONS
-- Uses Supabase Vault for encrypted secret storage
-- ============================================================================

-- ============================================================================
-- STORE CREDENTIAL FUNCTION
-- Encrypts and stores a credential using Supabase Vault
-- ============================================================================
CREATE OR REPLACE FUNCTION store_credential(
    p_project_id UUID,
    p_key TEXT,
    p_value TEXT,
    p_source TEXT,
    p_severity TEXT DEFAULT 'medium'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault
AS $$
DECLARE
    secret_id UUID;
    credential_id UUID;
    secret_name TEXT;
BEGIN
    -- Create a unique name for the vault secret
    secret_name := 'battery_cred_' || p_project_id || '_' || p_key;

    -- Check if credential already exists
    SELECT id INTO credential_id
    FROM project_credentials
    WHERE project_id = p_project_id AND key = p_key;

    IF credential_id IS NOT NULL THEN
        -- Get existing secret ID from encrypted_value and update it
        SELECT encrypted_value::UUID INTO secret_id
        FROM project_credentials
        WHERE id = credential_id;

        -- Update the secret in vault
        PERFORM vault.update_secret(secret_id, p_value, secret_name, 'Battery credential: ' || p_key);

        -- Update the credential record
        UPDATE project_credentials
        SET source = p_source,
            severity = p_severity
        WHERE id = credential_id;

        RETURN credential_id;
    ELSE
        -- Create new secret in vault
        secret_id := vault.create_secret(
            p_value,
            secret_name,
            'Battery credential: ' || p_key
        );

        -- Insert credential record with vault secret ID as encrypted_value
        INSERT INTO project_credentials (project_id, key, encrypted_value, source, severity)
        VALUES (p_project_id, p_key, secret_id::TEXT, p_source, p_severity)
        RETURNING id INTO credential_id;

        RETURN credential_id;
    END IF;
END;
$$;

-- ============================================================================
-- DECRYPT CREDENTIAL FUNCTION
-- Retrieves and decrypts a credential from Supabase Vault
-- ============================================================================
CREATE OR REPLACE FUNCTION decrypt_credential(p_credential_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault
AS $$
DECLARE
    secret_id UUID;
    decrypted_value TEXT;
BEGIN
    -- Get the vault secret ID from the credential
    SELECT encrypted_value::UUID INTO secret_id
    FROM project_credentials
    WHERE id = p_credential_id;

    IF secret_id IS NULL THEN
        RAISE EXCEPTION 'Credential not found';
    END IF;

    -- Get decrypted value from vault
    SELECT decrypted_secret INTO decrypted_value
    FROM vault.decrypted_secrets
    WHERE id = secret_id;

    IF decrypted_value IS NULL THEN
        RAISE EXCEPTION 'Secret not found in vault';
    END IF;

    RETURN decrypted_value;
END;
$$;

-- ============================================================================
-- DECRYPT CREDENTIAL BY ENCRYPTED VALUE (for edge functions)
-- ============================================================================
CREATE OR REPLACE FUNCTION decrypt_credential(encrypted_text TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault
AS $$
DECLARE
    decrypted_value TEXT;
BEGIN
    -- The encrypted_text is actually the vault secret ID
    SELECT decrypted_secret INTO decrypted_value
    FROM vault.decrypted_secrets
    WHERE id = encrypted_text::UUID;

    IF decrypted_value IS NULL THEN
        RAISE EXCEPTION 'Secret not found in vault';
    END IF;

    RETURN decrypted_value;
END;
$$;

-- ============================================================================
-- BULK STORE CREDENTIALS FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION store_credentials_bulk(
    credentials JSONB
)
RETURNS SETOF UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault
AS $$
DECLARE
    cred JSONB;
    result_id UUID;
BEGIN
    FOR cred IN SELECT * FROM jsonb_array_elements(credentials)
    LOOP
        result_id := store_credential(
            (cred->>'project_id')::UUID,
            cred->>'key',
            cred->>'value',
            cred->>'source',
            COALESCE(cred->>'severity', 'medium')
        );
        RETURN NEXT result_id;
    END LOOP;
END;
$$;

-- ============================================================================
-- DELETE CREDENTIAL FUNCTION
-- Removes credential and its vault secret
-- ============================================================================
CREATE OR REPLACE FUNCTION delete_credential(p_credential_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, vault
AS $$
DECLARE
    secret_id UUID;
BEGIN
    -- Get the vault secret ID
    SELECT encrypted_value::UUID INTO secret_id
    FROM project_credentials
    WHERE id = p_credential_id;

    IF secret_id IS NOT NULL THEN
        -- Delete from vault
        DELETE FROM vault.secrets WHERE id = secret_id;
    END IF;

    -- Delete the credential record
    DELETE FROM project_credentials WHERE id = p_credential_id;
END;
$$;

-- Grant execute permissions to service role
GRANT EXECUTE ON FUNCTION store_credential(UUID, TEXT, TEXT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION decrypt_credential(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION decrypt_credential(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION store_credentials_bulk(JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION delete_credential(UUID) TO service_role;
