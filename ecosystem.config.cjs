module.exports = {
  apps: [
    {
      name: "hidefriends",
      script: "dist/index.js",
      interpreter: "node",
      cwd: __dirname,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 5000,
      watch: false,
      time: true,
      merge_logs: true,
      out_file: "logs/hidefriends-out.log",
      error_file: "logs/hidefriends-error.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
