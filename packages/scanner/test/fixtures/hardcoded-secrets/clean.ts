// This file is clean - no secrets

const config = {
	apiUrl: "https://api.example.com",
	timeout: 5000,
	maxRetries: 3,
	apiKey: process.env.API_KEY,
	secret: process.env.SECRET,
};

export default config;
