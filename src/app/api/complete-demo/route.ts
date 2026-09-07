import { POST as completeTestPayment } from "../payments/complete-test/route";

// Deprecated compatibility endpoint. Customer-facing code uses /api/payments/complete-test.
export async function POST(request: Request) {
  return completeTestPayment(request);
}
