import PolicyPage, { policyMetadata } from "@/components/content/PolicyPage";

const SLUG = "returns";
const TITLE = "Return & Refund Policy";

export const revalidate = 60;
export const metadata = policyMetadata(SLUG, TITLE);

export default function Page() {
  return <PolicyPage slug={SLUG} title={TITLE} />;
}
