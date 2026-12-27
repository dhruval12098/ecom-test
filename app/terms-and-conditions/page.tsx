import PolicyPage, { policyMetadata } from "@/components/content/PolicyPage";

const SLUG = "terms-and-conditions";
const TITLE = "Terms and Conditions";

export const revalidate = 60;
export const metadata = policyMetadata(SLUG, TITLE);

export default function Page() {
  return <PolicyPage slug={SLUG} title={TITLE} />;
}
