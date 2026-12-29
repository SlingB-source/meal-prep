import{defineConfig,devices}from'@playwright/test';
export default defineConfig({testDir:'tests',testMatch:'*.spec.js',fullyParallel:true,forbidOnly:!!process.env.CI,retries:0,workers:process.env.CI?2:4,timeout:25000,expect:{timeout:4000},reporter:[['list'],['html',{open:'never'}]],
 use:{baseURL:'http://localhost:4174/meal-prep/',screenshot:'only-on-failure',trace:'retain-on-failure',reducedMotion:'reduce',serviceWorkers:'block',timezoneId:'America/Toronto'},
 webServer:{command:'node tests/serve.js',url:'http://localhost:4174/meal-prep/',reuseExistingServer:!process.env.CI},
 projects:[{name:'iphone',use:{...devices['iPhone 15']}},{name:'iphone-se',use:{...devices['iPhone SE']}},{name:'android',use:{...devices['Pixel 7']}}]});
