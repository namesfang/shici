const path = require('node:path');

module.exports = {
	apps: [
		{
			name: 'shici',
			cwd: __dirname,
			script: 'build/index.js',
			node_args: '--env-file=.env',
			instances: 1,
			exec_mode: 'fork',
			autorestart: true,
			max_memory_restart: '512M',
			time: true,
			merge_logs: true,
			out_file: path.join(__dirname, 'logs', 'out.log'),
			error_file: path.join(__dirname, 'logs', 'error.log'),
			env: {
				NODE_ENV: 'production'
			}
		}
	]
};
