// dlx 격리 실행에서도 로드되도록 @playwright/test import 없이 plain config 사용
export default {
  testDir: "e2e",
  timeout: 20_000,
  use: {
    baseURL: process.env.E2E_URL ?? "http://127.0.0.1:1420",
  },
};
