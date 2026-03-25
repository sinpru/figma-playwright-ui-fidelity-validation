import * as path from 'path';

export const CONFIG = {
	figma: {
		apiUrl: 'https://api.figma.com/v1',
		cacheDir: path.join(process.cwd(), '.figma-cache'),
		defaultFileKey: 'nnvn4QoP2YKYrutiLSxEKH',
	},
	web: {
		defaultUrl: 'http://localhost:4200/home',
		login: {
			url: 'http://localhost:4200/login',
			username: 'admin',
			password: 'admin',
			usernameSelector: '#username',
			passwordSelector: '#password',
			submitSelector: '.btn-login',
			waitUrl: '**/home',
		},
	},
};

export const STATIC_MOCKS: Record<string, any> = {
	'3:5': {
		id: '3:5',
		name: 'Heading 1',
		type: 'FRAME',
		absoluteBoundingBox: { x: -56, y: 498, width: 312, height: 123 },
		fills: [],
	},
	'3:40': {
		id: '3:40',
		name: 'Header',
		type: 'FRAME',
		absoluteBoundingBox: { x: 2076, y: 200, width: 1681, height: 62 },
		fills: [],
	},
};
