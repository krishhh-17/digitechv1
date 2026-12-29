// Master runner for all DigiTech JS API, controller, middleware, and full-flow test scripts.
// Usage: npm --prefix server run test:api

import { API_BASE } from './helpers.mjs';
import { runHealthAndDiscoveryTests } from './test-health-and-discovery.mjs';
import { runCatalogPublicTests } from './test-catalog-public.mjs';
import { runAuthAndRbacTests } from './test-auth-and-rbac.mjs';
import { runAdminCrudAndUploadsTests } from './test-admin-crud-and-uploads.mjs';
import { runEnquiriesFullFlowTests } from './test-enquiries-full-flow.mjs';
import { runRazorpayWebhookTests } from './test-razorpay-webhooks.mjs';
import { runCrmTests } from './test-crm.mjs';

console.log(`Running DigiTech JS test suites against ${API_BASE}`);

const suites = [
  runHealthAndDiscoveryTests,
  runCatalogPublicTests,
  runAuthAndRbacTests,
  runAdminCrudAndUploadsTests,
  runEnquiriesFullFlowTests,
  runRazorpayWebhookTests,
  runCrmTests,
];

const results = [];
for (const runSuite of suites) {
  results.push(await runSuite());
}

const totalPassed = results.reduce((sum, r) => sum + r.passed, 0);
const totalFailed = results.reduce((sum, r) => sum + r.failed, 0);

console.log('\n========================================');
console.log(`TOTAL: ${totalPassed} passed, ${totalFailed} failed across ${results.length} suites`);
console.log('========================================');

if (totalFailed > 0) {
  process.exit(1);
}
