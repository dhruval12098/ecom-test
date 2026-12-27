import PolicyPage, { policyMetadata } from "@/components/content/PolicyPage";

const SLUG = "privacy-policy";
const TITLE = "Privacy Policy";

export const revalidate = 60;
export const metadata = policyMetadata(SLUG, TITLE);

export default function Page() {
  return <PolicyPage slug={SLUG} title={TITLE} />;
}
