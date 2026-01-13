// Config with hardcoded secrets

const config = {
	// AWS credentials
	awsAccessKey: "AKIAIOSFODNN7ZZZZZZZ",

	// Stripe key (fake for testing)
	stripeKey: "sk_test_FAKEFAKEFAKEFAKEFAKEFAKEFAKE12345",

	// Database URL with credentials
	databaseUrl: "postgres://admin:secretpass123@db.prod.internal:5432/app",

	// Safe - using environment variable (should NOT be detected)
	safeApiKey: process.env.API_KEY,

	// Safe - placeholder (should NOT be detected)
	placeholderKey: "your_api_key_here",
};

export default config;
